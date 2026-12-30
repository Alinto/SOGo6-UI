import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { CalendarNamesContext } from '../../hooks/use-spoken-event'
import { MonthEventContent, TimeGridEventContent } from '../grid-event'

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppSelector: (select: (state: unknown) => unknown) =>
    select({ auth: { user: { email: 'me@example.com' } } }),
}))

type Props = ComponentProps<typeof TimeGridEventContent>

const renderEvent = (
  Content: typeof TimeGridEventContent,
  event: Partial<Props['event']> = {},
  props: Partial<Props> = {}
) =>
  render(
    <CalendarNamesContext.Provider value={{ 'cal-1': 'Work' }}>
      <button type="button">
        <Content
          {...({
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
      </button>
    </CalendarNamesContext.Provider>
  )

/** The library draws the button around an event of the time grid. */
const spokenName = () => screen.getByRole('button').textContent

describe.each([
  ['time grid', TimeGridEventContent],
  ['month', MonthEventContent],
])('event of the %s', (_, Content) => {
  it('tells the date, the times, the place and the calendar, once', () => {
    renderEvent(Content, { location: 'Room 2' })
    const button = screen.getByRole('button', {
      name: /^Team meeting ?, Monday, December 21, 2026.*9:00.*10:30.*, Room 2, Work$/,
    })
    expect(button).toBeInTheDocument()
  })

  it('tells that an event lasts all day', () => {
    renderEvent(Content, { all_day: true, allDay: true })
    expect(spokenName()).toContain('grid.all_day.string')
  })

  it('tells that an event is recurring', () => {
    renderEvent(Content, { recurrence_id: '2026-12-21' })
    expect(spokenName()).toContain('grid.recurring.string')
  })

  it.each([
    ['cancelled', { status: 'cancelled' as const }],
    [
      'unanswered',
      {
        attendees: [
          { email: 'Me@example.com', status: 'needs-action' },
          { email: 'other@example.com', status: 'accepted' },
        ] as Props['event']['attendees'],
      },
    ],
  ])('tells that an event is %s', (state, event) => {
    renderEvent(Content, event)
    expect(spokenName()).toContain(`${state}.string`)
  })
})

describe('control of an event', () => {
  it.each([
    ['time grid', TimeGridEventContent],
    ['month', MonthEventContent],
  ])('is only added where the library has none: %s', (_, Content) => {
    const event = {
      title: 'Team meeting',
      allDay: false,
      start: new Date(2026, 11, 21, 9, 0),
      end: new Date(2026, 11, 21, 10, 30),
    } as Props['event']
    const { rerender } = render(<Content event={event} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()

    rerender(<Content event={event} slotStart={new Date(2026, 11, 21)} />)
    expect(
      screen.getByRole('button', { name: /^Team meeting ?, / })
    ).toBeInTheDocument()
  })
})
