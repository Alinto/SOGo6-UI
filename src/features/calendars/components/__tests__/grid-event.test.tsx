import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { CalendarNamesContext } from '../../hooks/use-spoken-event'
import GridEvent from '../grid-event'

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppSelector: (select: (state: unknown) => unknown) =>
    select({ auth: { user: { email: 'me@example.com' } } }),
}))

type Props = ComponentProps<typeof GridEvent>

const renderEvent = (
  event: Partial<Props['event']> = {},
  props: Partial<Props> = {}
) =>
  render(
    <CalendarNamesContext.Provider value={{ 'cal-1': 'Work' }}>
      <GridEvent
        {...({
          title: 'Team meeting',
          event: {
            title: 'Team meeting',
            calendar_id: 'cal-1',
            allDay: false,
            start: new Date(2026, 11, 21, 9, 0),
            end: new Date(2026, 11, 21, 10, 30),
            ...event,
          },
          ...props,
        } as Props)}
      />
    </CalendarNamesContext.Provider>
  )

describe('GridEvent', () => {
  it('tells the date, the times and the calendar', () => {
    const { container } = renderEvent({ location: 'Room 2' })
    expect(container).toHaveTextContent(/^Team meeting ?, /)
    expect(container).toHaveTextContent(/Monday, December 21, 2026/)
    expect(container).toHaveTextContent(/9:00.*10:30/)
    expect(container).toHaveTextContent(/Room 2, Work$/)
  })

  it('tells that an event lasts all day or is cancelled', () => {
    const { container } = renderEvent({ all_day: true, status: 'cancelled' })
    expect(container).toHaveTextContent('grid.all_day.string')
    expect(container).toHaveTextContent('grid.cancelled.string')
  })

  it('tells that an event is recurring', () => {
    const { container } = renderEvent({ recurrence_id: '2026-12-21' })
    expect(container).toHaveTextContent('grid.recurring.string')
  })

  it.each([
    ['needs-action' as const, true],
    ['accepted' as const, false],
  ])('for a %s invitation, tells an answer is expected: %s', (status, told) => {
    const { container } = renderEvent({
      attendees: [
        { email: 'Me@example.com', status },
        { email: 'other@example.com', status: 'needs-action' },
      ] as Props['event']['attendees'],
    })
    expect(container.textContent?.includes('grid.answer_expected.string')).toBe(
      told
    )
  })

  it('is a button only where the grid does not provide one', () => {
    const { unmount } = renderEvent()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    unmount()

    renderEvent({}, { slotStart: new Date(2026, 11, 21) })
    expect(
      screen.getByRole('button', { name: /^Team meeting ?, / })
    ).toBeInTheDocument()
  })
})
