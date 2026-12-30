import { fireEvent, render, screen } from '@testing-library/react'
import {
  MonthDateHeader,
  MonthWeekdayHeader,
  WeekDayHeader,
} from '../grid-headers'

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string, values?: Record<string, string>) =>
    values?.day ? `${key} ${values.day}` : key,
}))

const day = new Date(2026, 11, 21)

describe('grid headers', () => {
  it('opens a day of the month from its number, named with the full date', () => {
    const onDrillDown = jest.fn()
    render(<MonthDateHeader date={day} label="21" onDrillDown={onDrillDown} />)
    const button = screen.getByRole('button', { name: /Monday, December 21$/ })
    expect(button).not.toHaveAttribute('aria-current')
    fireEvent.click(button)
    expect(onDrillDown).toHaveBeenCalled()
  })

  it('names a column of the month with the whole weekday', () => {
    render(<MonthWeekdayHeader date={day} />)
    expect(screen.getByText('Mon')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('Monday')).toBeInTheDocument()
  })

  it('marks today, also on the button of the library', () => {
    const today = new Date()
    const { unmount } = render(
      <MonthDateHeader date={today} label="1" onDrillDown={jest.fn()} />
    )
    expect(screen.getByRole('button')).toHaveAttribute('aria-current', 'date')
    unmount()

    const { rerender } = render(
      <button type="button">
        <WeekDayHeader date={today} />
      </button>
    )
    expect(screen.getByRole('button')).toHaveAttribute('aria-current', 'date')
    rerender(
      <button type="button">
        <WeekDayHeader date={new Date(2020, 0, 1)} />
      </button>
    )
    expect(
      screen.getByRole('button', { name: 'Wednesday, January 1, 2020' })
    ).not.toHaveAttribute('aria-current')
  })
})
