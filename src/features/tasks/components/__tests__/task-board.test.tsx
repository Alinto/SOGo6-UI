import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}))

import type { Calendar } from '@/features/calendars/calendars-types'
import TaskBoard from '../task-board'

const calendars = [
  { key: 'cal-1', id: 'cal-1', name: 'Personal' },
] as unknown as Calendar[]

describe('TaskBoard', () => {
  it('puts each task in the column of its status', () => {
    render(
      <TaskBoard
        tasks={[
          { id: 'a', key: 'a', title: 'Todo', status: 'needs_action' },
          {
            id: 'b',
            key: 'b',
            title: 'Doing',
            status: 'in_process',
            percent_complete: 30,
          },
          { id: 'c', key: 'c', title: 'Done', status: 'completed' },
          { id: 'd', key: 'd', title: 'Dropped', status: 'cancelled' },
        ]}
        calendars={calendars}
        onOpen={jest.fn()}
        onChangeStatus={jest.fn()}
      />
    )
    expect(
      screen.getByTestId('task-board-column-needs_action')
    ).toHaveTextContent('Todo')
    expect(
      screen.getByTestId('task-board-column-in_process')
    ).toHaveTextContent('Doing')
    const done = screen.getByTestId('task-board-column-completed')
    expect(done).toHaveTextContent('Done')
    expect(done).toHaveTextContent('Dropped')
  })

  it('shows a drop hint in empty columns and opens cards on click', async () => {
    const onOpen = jest.fn()
    render(
      <TaskBoard
        tasks={[{ id: 'a', key: 'a', title: 'Todo', status: 'needs_action' }]}
        calendars={calendars}
        onOpen={onOpen}
        onChangeStatus={jest.fn()}
      />
    )
    expect(screen.getAllByText('board.empty.string')).toHaveLength(2)
    await userEvent.click(screen.getByTestId('task-card-a'))
    expect(onOpen).toHaveBeenCalledWith('a')
  })

  it('opens a focused card with Enter, and names it after the task', async () => {
    const onOpen = jest.fn()
    render(
      <TaskBoard
        tasks={[{ id: 'a', key: 'a', title: 'Todo', status: 'needs_action' }]}
        calendars={calendars}
        onOpen={onOpen}
        onChangeStatus={jest.fn()}
      />
    )
    screen.getByRole('button', { name: 'Todo' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onOpen).toHaveBeenCalledWith('a')
  })
})
