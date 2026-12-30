import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import TimelineFreeBusy from '../timeline-freebusy'
import type { PersonFreeBusy } from '../utils'

jest.mock('next-intl', () => {
  const { calendarsMessagesT } = require('../calendars-intl-mock')
  return {
    useLocale: () => 'en',
    useTranslations:
      (namespace: string) =>
      (key: string, values?: Record<string, string | number>) =>
        calendarsMessagesT(
          `${namespace.replace(/^CALENDARS\./, '')}.${key}`,
          values
        ),
  }
})

const alice = { name: 'Alice', email: 'alice@example.com' }
const bob = { name: 'Bob', email: 'bob@example.com' }
const at = (time: string) => new Date(`2026-05-18T${time}:00Z`)
const busyBob: PersonFreeBusy = {
  member: bob,
  periods: [{ start: at('15:00'), end: at('17:30'), tentative: false }],
}

const setup = (
  props: Partial<React.ComponentProps<typeof TimelineFreeBusy>> = {}
) => {
  const onPick = jest.fn()
  const view = render(
    <TimelineFreeBusy
      teamMembers={[alice, bob]}
      people={[{ member: alice, periods: [] }, busyBob]}
      isLoading={false}
      day="2026-05-18"
      isEventDay
      start={at('10:00')}
      end={at('11:00')}
      timeZone="UTC"
      workingHours={{ start: 9, end: 16 }}
      onPreviousDay={jest.fn()}
      onNextDay={jest.fn()}
      onEventDay={jest.fn()}
      onPick={onPick}
      {...props}
    />
  )
  return { onPick, ...view }
}

describe('TimelineFreeBusy', () => {
  it('draws the event with its duration and the periods taken', () => {
    setup()
    // 8:00 to 18:00 is drawn: an hour is a tenth of the width.
    expect(screen.getByTestId('free-busy-event')).toHaveStyle({
      left: '20%',
      width: '10%',
    })
    expect(screen.getByTestId('free-busy-event')).toHaveClass('border-primary')
    expect(screen.getByTestId('free-busy-busy')).toHaveStyle({
      left: '70%',
      width: '25%',
    })
    expect(screen.getByText(/^Busy 3 PM – 5:30\sPM$/)).toBeInTheDocument()
  })

  it('marks the event when someone is taken', () => {
    setup({ start: at('16:00'), end: at('17:00') })
    expect(screen.getByTestId('free-busy-event')).toHaveClass('border-warning')
  })

  it('does not show an unknown calendar as free', () => {
    setup({ people: [{ member: alice, periods: null }, busyBob] })
    expect(screen.getAllByText('Unknown')).toHaveLength(2)
  })

  it('tells tentative periods from busy ones', () => {
    setup({
      people: [
        {
          member: alice,
          periods: [{ start: at('12:00'), end: at('13:00'), tentative: true }],
        },
        busyBob,
      ],
    })
    expect(screen.getByTestId('free-busy-tentative')).toBeInTheDocument()
    expect(screen.getByText('Tentative')).toBeInTheDocument()
  })

  it('moves the event to the time clicked', () => {
    const { onPick } = setup()
    const grid = screen.getByTestId('free-busy-grid')
    jest
      .spyOn(grid, 'getBoundingClientRect')
      .mockReturnValue({ left: 100, width: 400 } as DOMRect)
    // 235 px in: 13:52, so the quarter starting at 13:45.
    fireEvent.click(grid, { clientX: 335 })
    expect(onPick).toHaveBeenCalledWith(new Date(2026, 4, 18, 13, 45))
  })

  it('is read-only without onPick', () => {
    setup({ onPick: undefined })
    fireEvent.click(screen.getByTestId('free-busy-grid'), { clientX: 10 })
    expect(
      screen.queryByText('Click a time to move the event')
    ).not.toBeInTheDocument()
  })

  it('browses days and comes back to the event', () => {
    const onNextDay = jest.fn()
    const onEventDay = jest.fn()
    setup({ day: '2026-05-19', isEventDay: false, onNextDay, onEventDay })
    expect(screen.getByText('Tue, May 19')).toBeInTheDocument()
    expect(screen.queryByTestId('free-busy-event')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }))
    fireEvent.click(screen.getByRole('button', { name: 'Back to event' }))
    expect(onNextDay).toHaveBeenCalled()
    expect(onEventDay).toHaveBeenCalled()
  })

  it('says when there is no data, but not while loading', () => {
    const { unmount } = setup({ people: null })
    expect(screen.getByText('No availability data')).toBeInTheDocument()
    unmount()
    setup({ people: null, isLoading: true })
    expect(screen.queryByText('No availability data')).not.toBeInTheDocument()
    expect(screen.getByText('Alice')).toBeInTheDocument()
  })

  it('says what the bars show, day by day, for screen readers', () => {
    setup()
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent(/Free$/)
    expect(items[1]).toHaveTextContent(/Busy 3 PM – 5:30\sPM$/)
  })
})
