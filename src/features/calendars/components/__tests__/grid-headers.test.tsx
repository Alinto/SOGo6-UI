import { fireEvent, render, screen } from '@testing-library/react'
import {
  MonthDateHeader,
  MonthShowMore,
  ShowDayContext,
  WeekDayHeader,
} from '../grid-headers'

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string) => key,
}))

const day = new Date(2026, 11, 21)
const spokenDay = 'Monday, December 21, 2026'

describe('grid headers', () => {
  it('opens a day of the month from its number, named with the full date', () => {
    const onDrillDown = jest.fn()
    render(
      <MonthDateHeader
        date={day}
        label="21"
        drilldownView="day"
        isOffRange={false}
        onDrillDown={onDrillDown}
      />
    )
    const button = screen.getByRole('button', { name: spokenDay })
    expect(button).not.toHaveAttribute('aria-current')
    fireEvent.click(button)
    expect(onDrillDown).toHaveBeenCalled()
  })

  it('marks today, also on the button of the library', () => {
    const today = new Date()
    const { unmount } = render(
      <MonthDateHeader
        date={today}
        label="1"
        drilldownView="day"
        isOffRange={false}
        onDrillDown={jest.fn()}
      />
    )
    expect(screen.getByRole('button')).toHaveAttribute('aria-current', 'date')
    unmount()

    const { rerender } = render(
      <button type="button">
        <WeekDayHeader date={today} label="1 Mon" />
      </button>
    )
    expect(screen.getByRole('button')).toHaveAttribute('aria-current', 'date')
    rerender(
      <button type="button">
        <WeekDayHeader date={new Date(2020, 0, 1)} label="1 Wed" />
      </button>
    )
    expect(
      screen.getByRole('button', { name: 'Wednesday, January 1, 2020' })
    ).not.toHaveAttribute('aria-current')
  })

  it('opens the day of the hidden events', () => {
    const showDay = jest.fn()
    render(
      <ShowDayContext.Provider value={showDay}>
        <MonthShowMore
          {...({ slotDate: day, count: 3 } as React.ComponentProps<
            typeof MonthShowMore
          >)}
        />
      </ShowDayContext.Provider>
    )
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(`${spokenDay}$`) })
    )
    expect(showDay).toHaveBeenCalledWith(day)
  })
})
