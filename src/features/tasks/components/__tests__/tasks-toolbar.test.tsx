import { configureStore } from '@reduxjs/toolkit'
import '@testing-library/jest-dom'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

import tasksUiReducer, {
  setStatusFilter,
  setViewMode,
} from '../../store/tasks-ui-slice'
import TasksToolbar from '../tasks-toolbar'

function setup(canSelect = true) {
  const store = configureStore({ reducer: { tasksUi: tasksUiReducer } })
  const onEnterSelectionMode = jest.fn()
  render(
    <Provider store={store}>
      <TasksToolbar
        title="All tasks"
        subtitle="3 open tasks"
        canSelect={canSelect}
        onEnterSelectionMode={onEnterSelectionMode}
      />
    </Provider>
  )
  return { store, onEnterSelectionMode }
}

describe('TasksToolbar', () => {
  it('shows the title and count', () => {
    setup()
    expect(
      screen.getByRole('heading', { name: 'All tasks' })
    ).toBeInTheDocument()
    expect(screen.getByTestId('tasks-count')).toHaveTextContent('3 open tasks')
  })

  it('switches to the board and back', async () => {
    const { store } = setup()
    await userEvent.click(screen.getByTestId('tasks-view-board'))
    expect(store.getState().tasksUi.viewMode).toBe('board')
    // Selection is a list feature.
    expect(
      screen.queryByTestId('tasks-enter-selection-mode')
    ).not.toBeInTheDocument()
    await userEvent.click(screen.getByTestId('tasks-view-list'))
    expect(store.getState().tasksUi.viewMode).toBe('list')
  })

  it('offers only the list in a single-status view', () => {
    const { store } = setup()
    act(() => {
      store.dispatch(setViewMode('board'))
      store.dispatch(setStatusFilter('completed'))
    })
    expect(screen.queryByTestId('tasks-view-board')).not.toBeInTheDocument()
    // The list is shown, so its selection mode is back.
    expect(screen.getByTestId('tasks-enter-selection-mode')).toBeInTheDocument()
    // The board stays the chosen view for the views that offer it.
    expect(store.getState().tasksUi.viewMode).toBe('board')
  })

  it('enters selection mode only when there is something to select', async () => {
    const { onEnterSelectionMode } = setup()
    await userEvent.click(screen.getByTestId('tasks-enter-selection-mode'))
    expect(onEnterSelectionMode).toHaveBeenCalled()
  })

  it('disables selection without tasks', () => {
    setup(false)
    expect(screen.getByTestId('tasks-enter-selection-mode')).toBeDisabled()
  })
})
