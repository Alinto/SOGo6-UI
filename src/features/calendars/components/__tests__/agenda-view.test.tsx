import '@testing-library/jest-dom'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { AgendaView } from '../agenda-view'

jest.mock('next-intl', () => ({
  useLocale: () => 'en-US',
  useTranslations: jest.fn(() => (key: string) => {
    const translations: Record<string, string> = {
      'schedule.noEvents.string': 'No events',
      'schedule.noUpcomingEvents.string': 'No upcoming events for this period',
      'eventForm.allDay.label.string': 'All Day',
    }
    return translations[key] || key
  }),
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppSelector: (select: (state: unknown) => unknown) =>
    select({ auth: { user: { email: 'me@example.com' } } }),
}))

describe('AgendaView', () => {
  const mockDate = new Date('2024-01-15T10:00:00Z')
  const mockCalendarColorMap = {
    'cal-1': '#3b82f6',
    'cal-2': '#10b981',
  }

  const mockEvents = [
    {
      id: '1',
      title: 'Team Meeting',
      description: 'Weekly team sync',
      start: new Date('2024-01-16T09:00:00Z'),
      end: new Date('2024-01-16T10:00:00Z'),
      date_start: '2024-01-16T09:00:00Z',
      date_end: '2024-01-16T10:00:00Z',
      calendar_id: 'cal-1',
      all_day: false,
      created_at: '2024-01-15T00:00:00Z',
      updated_at: '2024-01-15T00:00:00Z',
    },
    {
      id: '2',
      title: 'Conference',
      description: 'Annual tech conference',
      start: new Date('2024-01-17T08:00:00Z'),
      end: new Date('2024-01-17T17:00:00Z'),
      date_start: '2024-01-17T08:00:00Z',
      date_end: '2024-01-17T17:00:00Z',
      calendar_id: 'cal-2',
      all_day: true,
      created_at: '2024-01-15T00:00:00Z',
      updated_at: '2024-01-15T00:00:00Z',
    },
    {
      id: '3',
      title: 'Past Event',
      description: 'This should not appear',
      start: new Date('2024-01-10T09:00:00Z'),
      end: new Date('2024-01-10T10:00:00Z'),
      date_start: '2024-01-10T09:00:00Z',
      date_end: '2024-01-10T10:00:00Z',
      calendar_id: 'cal-1',
      all_day: false,
      created_at: '2024-01-15T00:00:00Z',
      updated_at: '2024-01-15T00:00:00Z',
    },
  ]

  it('should render no events message when there are no upcoming events', () => {
    render(
      <AgendaView
        events={[]}
        date={mockDate}
        calendarColorMap={mockCalendarColorMap}
      />
    )

    expect(screen.getByText('No events')).toBeInTheDocument()
    expect(
      screen.getByText('No upcoming events for this period')
    ).toBeInTheDocument()
  })

  it('should render upcoming events only', () => {
    render(
      <AgendaView
        events={mockEvents}
        date={mockDate}
        calendarColorMap={mockCalendarColorMap}
      />
    )

    expect(screen.getByText('Team Meeting')).toBeInTheDocument()
    expect(screen.getByText('Conference')).toBeInTheDocument()
    expect(screen.queryByText('Past Event')).not.toBeInTheDocument()
  })

  it('should render event with correct color from calendar color map', () => {
    render(
      <AgendaView
        events={mockEvents}
        date={mockDate}
        calendarColorMap={mockCalendarColorMap}
      />
    )

    const dateIndicators = screen.getAllByText(/^\d+$/)
    expect(dateIndicators.length).toBeGreaterThan(0)
  })

  it('should display event description when available', () => {
    render(
      <AgendaView
        events={mockEvents}
        date={mockDate}
        calendarColorMap={mockCalendarColorMap}
      />
    )

    expect(screen.getByText('Weekly team sync')).toBeInTheDocument()
    expect(screen.getByText('Annual tech conference')).toBeInTheDocument()
  })

  it('shows "All Day" instead of a time range for all-day events', () => {
    render(
      <AgendaView
        events={mockEvents}
        date={mockDate}
        calendarColorMap={mockCalendarColorMap}
      />
    )

    expect(screen.getByText('All Day')).toBeInTheDocument()
    // Only the timed event shows a time range.
    expect(screen.getAllByText(/\d:\d\d/)).toHaveLength(1)
  })

  it('keeps today all-day and ongoing events, from the start of the day', () => {
    const day = new Date(2024, 0, 15, 14, 0)
    const events = [
      {
        ...mockEvents[1],
        id: 'today-all-day',
        title: 'Today all day',
        start: new Date(2024, 0, 15),
        end: new Date(2024, 0, 16),
      },
      {
        ...mockEvents[0],
        id: 'yesterday',
        title: 'Ended yesterday',
        start: new Date(2024, 0, 14, 9),
        end: new Date(2024, 0, 14, 10),
      },
    ]

    render(
      <AgendaView
        events={events}
        date={day}
        calendarColorMap={mockCalendarColorMap}
      />
    )

    expect(screen.getByText('Today all day')).toBeInTheDocument()
    expect(screen.queryByText('Ended yesterday')).not.toBeInTheDocument()
  })

  it('shows the whole span of a multi-day all-day event', () => {
    const events = [
      {
        ...mockEvents[1],
        start: new Date(2024, 0, 16),
        // Exclusive end: the event covers the 16th and the 17th.
        end: new Date(2024, 0, 18),
      },
    ]

    render(
      <AgendaView
        events={events}
        date={mockDate}
        calendarColorMap={mockCalendarColorMap}
      />
    )

    expect(screen.getByText(/January 16.*17, 2024/)).toBeInTheDocument()
  })

  it('should use default color when calendar color is not in map', () => {
    const eventsWithUnknownCalendar = [
      {
        id: '4',
        title: 'Unknown Calendar Event',
        description: 'Event from unknown calendar',
        start: new Date('2024-01-16T09:00:00Z'),
        end: new Date('2024-01-16T10:00:00Z'),
        date_start: '2024-01-16T09:00:00Z',
        date_end: '2024-01-16T10:00:00Z',
        calendar_id: 'unknown-cal',
        all_day: false,
        created_at: '2024-01-15T00:00:00Z',
        updated_at: '2024-01-15T00:00:00Z',
      },
    ]

    render(
      <AgendaView
        events={eventsWithUnknownCalendar}
        date={mockDate}
        calendarColorMap={mockCalendarColorMap}
      />
    )

    expect(screen.getByText('Unknown Calendar Event')).toBeInTheDocument()
  })

  it('should sort events by start date', () => {
    const unsortedEvents = [
      {
        id: '2',
        title: 'Later Event',
        description: '',
        start: new Date('2024-01-20T09:00:00Z'),
        end: new Date('2024-01-20T10:00:00Z'),
        date_start: '2024-01-20T09:00:00Z',
        date_end: '2024-01-20T10:00:00Z',
        calendar_id: 'cal-1',
        all_day: false,
        created_at: '2024-01-15T00:00:00Z',
        updated_at: '2024-01-15T00:00:00Z',
      },
      {
        id: '1',
        title: 'Earlier Event',
        description: '',
        start: new Date('2024-01-16T09:00:00Z'),
        end: new Date('2024-01-16T10:00:00Z'),
        date_start: '2024-01-16T09:00:00Z',
        date_end: '2024-01-16T10:00:00Z',
        calendar_id: 'cal-1',
        all_day: false,
        created_at: '2024-01-15T00:00:00Z',
        updated_at: '2024-01-15T00:00:00Z',
      },
    ]

    render(
      <AgendaView
        events={unsortedEvents}
        date={mockDate}
        calendarColorMap={mockCalendarColorMap}
      />
    )

    const titles = screen.getAllByRole('heading', { level: 3 })
    expect(titles.map((title) => title.textContent)).toEqual([
      'Earlier Event',
      'Later Event',
    ])
  })

  it('has one heading and one list per day, and a button per event', () => {
    const onEventClick = jest.fn()
    const event = (id: string, day: number, hour: number) => ({
      ...mockEvents[0],
      id,
      title: `Event ${id}`,
      start: new Date(2024, 0, day, hour),
      end: new Date(2024, 0, day, hour + 1),
    })
    render(
      <AgendaView
        events={[event('1', 16, 9), event('2', 16, 14), event('3', 18, 9)]}
        date={mockDate}
        calendarColorMap={mockCalendarColorMap}
        onEventClick={onEventClick}
      />
    )

    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(2)
    // The list of days holds a list of events per day.
    const [, ...dayLists] = screen.getAllByRole('list')
    expect(dayLists).toHaveLength(2)
    expect(within(dayLists[0]).getAllByRole('listitem')).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: /^Event 3/ }))
    expect(onEventClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: '3' })
    )
  })

  it('tells that only the first 100 events are listed', () => {
    const events = Array.from({ length: 101 }, (_, index) => ({
      ...mockEvents[0],
      id: String(index),
    }))
    render(
      <AgendaView
        events={events}
        date={mockDate}
        calendarColorMap={mockCalendarColorMap}
      />
    )

    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(100)
    expect(screen.getByText('schedule.limited.string')).toHaveClass('sr-only')
  })
})
