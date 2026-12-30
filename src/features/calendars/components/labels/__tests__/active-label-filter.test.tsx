import calendarUiReducer, {
  toggleLabelFilter,
} from '@/features/calendars/store/calendar-ui-slice'
import { configureStore } from '@reduxjs/toolkit'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import ActiveLabelFilter from '../active-label-filter'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))
jest.mock('../../../hooks/use-calendar-label-options', () => ({
  useCalendarLabelOptions: () => ({
    labels: [{ name: 'Client', color: '#ff0000' }],
  }),
}))

describe('ActiveLabelFilter', () => {
  it('shows only while a filter is on, and clears it', async () => {
    const store = configureStore({ reducer: { calendarUi: calendarUiReducer } })
    render(
      <Provider store={store}>
        <ActiveLabelFilter />
      </Provider>
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    act(() => {
      store.dispatch(toggleLabelFilter('Client'))
    })
    expect(screen.getByRole('status')).toHaveTextContent('Client')

    await userEvent.click(
      screen.getByRole('button', { name: 'labelFilter.clear.string' })
    )
    expect(store.getState().calendarUi.labelFilter).toEqual([])
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
