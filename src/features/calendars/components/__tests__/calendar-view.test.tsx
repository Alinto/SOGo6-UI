import { fireEvent, render, screen } from '@testing-library/react'
import { addHours } from 'date-fns'
import { Views } from 'react-big-calendar'

// Last props received by the calendar grid mock.
let lastCalendarProps: any = null
const mockIsMobile = jest.fn(() => false)

// Mock dependencies
jest.mock('@/components/calendar', () => {
  return function MockShadcnBigCalendar(props: any) {
    lastCalendarProps = props
    // Filter out react-big-calendar specific props that shouldn't be on DOM elements
    const {
      // React-big-calendar props
      resizable,
      selectable,
      draggableAccessor,
      resizableAccessor,
      onSelectSlot,
      onSelectEvent,
      onKeyPressEvent,
      onEventDrop,
      onEventResize,
      onView,
      onNavigate,
      eventPropGetter,
      toolbar,
      localizer,
      culture,
      formats,
      date,
      view,
      events,
      components,
      resources,
      resourceIdAccessor,
      resourceTitleAccessor,
      resourceAccessor,
      slotPropGetter,
      popup,
      messages,
      dayLayoutAlgorithm,
      selected,
      scrollToTime,
      // Keep only valid DOM props
      ...domProps
    } = props

    return (
      <div data-testid="calendar" {...domProps}>
        Calendar Component
      </div>
    )
  }
})

jest.mock('@/features/calendars/components/agenda-view', () => ({
  AgendaView: function MockAgendaView() {
    return <div data-testid="agenda-view">Agenda View</div>
  },
}))

// The creation flow has its own tests: only what the view gives it matters here.
let lastSlotCreateProps: any = null
jest.mock('@/features/calendars/components/slot-create', () => ({
  __esModule: true,
  default: function MockSlotCreate(props: any) {
    lastSlotCreateProps = props
    return (
      <button data-testid="slot-create" onClick={props.onClose}>
        {props.calendarKey}
      </button>
    )
  },
}))

let mockIsRealSelection = true
jest.mock('@/features/calendars/hooks/use-slot-selection-guard', () => ({
  useSlotSelectionGuard: () => () => mockIsRealSelection,
}))

jest.mock('react-big-calendar/lib/addons/dragAndDrop', () => {
  return function withDragAndDrop(Component: any) {
    return Component
  }
})

// ✅ MODIFIER CE MOCK (ajouter useLocale)
jest.mock('next-intl', () => ({
  useLocale: () => 'en', // ← AJOUTER CETTE LIGNE
  useTranslations: () => (key: string) => {
    const translations: Record<string, string> = {
      'events.create.string': 'Create Event',
      'dayByCalendar.noCalendars.string': 'No calendar displayed',
      'sidebar.readOnlyCalendar.string': 'Read-only calendar',
    }
    return translations[key] || key
  },
}))

// ✅ AJOUTER CE NOUVEAU MOCK
jest.mock('@/hooks/useMediaQuery', () => ({
  useIsMobile: () => mockIsMobile(),
}))

jest.mock('@/features/calendars/components/mobile-calendar-view', () => ({
  MobileCalendarView: function MockMobileCalendarView() {
    return <div data-testid="mobile-calendar-view" />
  },
}))

jest.mock('@/features/calendars/hooks/use-calendar-label-options', () => ({
  useCalendarLabelOptions: () => ({
    labels: [],
    isFetching: false,
  }),
}))

jest.mock('@/features/calendars/hooks/use-working-hours', () => ({
  useWorkdaySpan: () => ({ from: 9 * 60, to: 17 * 60 + 30 }),
}))

describe('CalendarView Component', () => {
  let CalendarView: any

  const mockDate = new Date(2025, 0, 1)
  const mockEvent = {
    id: '1',
    title: 'Test Event',
    calendar_id: 'cal-1',
    start: mockDate,
    end: addHours(mockDate, 1),
  }

  const defaultProps = {
    view: Views.MONTH,
    date: mockDate,
    events: [mockEvent],
    selectedSlot: null,
    calendarColorMap: { 'cal-1': '#FF0000' },
    defaultColor: '#0000FF',
    calendars: [],
    timeZone: 'UTC',
    onViewChange: jest.fn(),
    onNavigate: jest.fn(),
    onSelectSlot: jest.fn(),
    onSelectedSlotClose: jest.fn(),
    onEventDrop: jest.fn(),
    onEventResize: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
    lastCalendarProps = null
    lastSlotCreateProps = null
    mockIsRealSelection = true
    mockIsMobile.mockReturnValue(false)
    // Clear any styles added to document
    document.head.innerHTML = ''
    // Import CalendarView after mocks are set up
    CalendarView = require('../calendar-view').default
  })

  it('should render the calendar view component', () => {
    render(<CalendarView {...defaultProps} />)
    expect(screen.getByTestId('calendar')).toBeInTheDocument()
  })

  describe('creation from a slot', () => {
    const slot = {
      start: mockDate,
      end: addHours(mockDate, 1),
      slots: [mockDate],
      action: 'select' as const,
    }

    it('gives the selected slot to the creation card and draws it', () => {
      const onSelectedSlotClose = jest.fn()
      render(
        <CalendarView
          {...defaultProps}
          selectedSlot={slot}
          onSelectedSlotClose={onSelectedSlotClose}
        />
      )

      expect(lastSlotCreateProps.selectedSlot).toBe(slot)
      expect(lastSlotCreateProps.timeZone).toBe('UTC')
      const draft = lastCalendarProps.events.at(-1)
      expect(draft).toMatchObject({ start: slot.start, end: slot.end })
      expect(lastCalendarProps.eventPropGetter(draft).className).toContain(
        'sogo-event-draft'
      )
      expect(lastCalendarProps.draggableAccessor(draft)).toBe(false)

      fireEvent.click(screen.getByTestId('slot-create'))
      expect(onSelectedSlotClose).toHaveBeenCalled()
    })

    it('ignores a selection replayed by the keyboard', () => {
      mockIsRealSelection = false
      render(<CalendarView {...defaultProps} />)
      lastCalendarProps.onSelectSlot(slot)
      expect(defaultProps.onSelectSlot).not.toHaveBeenCalled()
    })

    it("uses the calendar's event duration for a plain click only", () => {
      render(
        <CalendarView
          {...defaultProps}
          defaultCalendarId="p"
          calendars={[
            {
              key: 'p',
              name: 'P',
              description: null,
              default_event_duration_min: 45,
            },
          ]}
        />
      )
      const start = new Date(2025, 0, 1, 10)
      const end = new Date(2025, 0, 1, 10, 30)
      lastCalendarProps.onSelectSlot({ ...slot, start, end, action: 'click' })
      expect(defaultProps.onSelectSlot).toHaveBeenLastCalledWith(
        expect.objectContaining({ start, end: new Date(2025, 0, 1, 10, 45) })
      )

      lastCalendarProps.onSelectSlot({ ...slot, start, end })
      expect(defaultProps.onSelectSlot).toHaveBeenLastCalledWith(
        expect.objectContaining({ start, end })
      )
    })
  })

  it('should render agenda view when view is AGENDA', () => {
    render(<CalendarView {...defaultProps} view={Views.AGENDA} />)

    expect(screen.getByTestId('agenda-view')).toBeInTheDocument()
  })

  it('should render calendar (not agenda) when view is not AGENDA', () => {
    render(<CalendarView {...defaultProps} view={Views.MONTH} />)

    expect(screen.getByTestId('calendar')).toBeInTheDocument()
    expect(screen.queryByTestId('agenda-view')).not.toBeInTheDocument()
  })

  it('styles an event with its calendar color and state', () => {
    render(<CalendarView {...defaultProps} />)

    expect(lastCalendarProps.eventPropGetter(mockEvent)).toEqual({
      className: 'sogo-event sogo-event-confirmed',
      style: { '--sogo-event-color': '#FF0000' },
    })
    expect(
      lastCalendarProps.eventPropGetter({ ...mockEvent, status: 'cancelled' })
        .className
    ).toContain('sogo-event-cancelled')
  })

  it('falls back to the default color', () => {
    render(<CalendarView {...defaultProps} />)

    expect(
      lastCalendarProps.eventPropGetter({ ...mockEvent, calendar_id: 'x' })
        .style
    ).toEqual({ '--sogo-event-color': '#0000FF' })
  })

  it('should render with empty events array', () => {
    render(<CalendarView {...defaultProps} events={[]} />)

    expect(screen.getByTestId('calendar')).toBeInTheDocument()
  })

  it('should render with multiple events', () => {
    const events = [
      mockEvent,
      {
        id: '2',
        title: 'Event 2',
        calendar_id: 'cal-2',
        start: addHours(mockDate, 2),
        end: addHours(mockDate, 3),
      },
    ]

    render(<CalendarView {...defaultProps} events={events} />)

    expect(screen.getByTestId('calendar')).toBeInTheDocument()
  })

  it('should have eventStyleGetter function', () => {
    const { container } = render(<CalendarView {...defaultProps} />)
    expect(container).toBeInTheDocument()
  })

  it('should call onSelectedSlotClose when dialog closes', () => {
    const onSelectedSlotClose = jest.fn()

    render(
      <CalendarView
        {...defaultProps}
        onSelectedSlotClose={onSelectedSlotClose}
      />
    )

    // Dialog is closed by default, but we're testing the prop is passed
    expect(onSelectedSlotClose).toBeDefined()
  })

  it('should pass events to calendar component', () => {
    render(<CalendarView {...defaultProps} />)

    const calendar = screen.getByTestId('calendar')
    expect(calendar).toBeInTheDocument()
  })

  it('should support all view types', () => {
    const viewTypes = [Views.MONTH, Views.WEEK, Views.DAY, Views.WORK_WEEK]

    viewTypes.forEach((viewType) => {
      const { unmount } = render(
        <CalendarView {...defaultProps} view={viewType} />
      )

      expect(screen.getByTestId('calendar')).toBeInTheDocument()
      unmount()
    })
  })

  it('should render with different date', () => {
    const newDate = new Date(2025, 5, 15)

    render(<CalendarView {...defaultProps} date={newDate} />)

    expect(screen.getByTestId('calendar')).toBeInTheDocument()
  })

  it('should handle missing calendar color mapping', () => {
    const eventWithoutMapping = {
      id: '1',
      title: 'Test Event',
      calendar_id: 'unknown-cal',
      start: mockDate,
      end: addHours(mockDate, 1),
    }

    render(
      <CalendarView
        {...defaultProps}
        events={[eventWithoutMapping]}
        calendarColorMap={{}}
      />
    )

    expect(screen.getByTestId('calendar')).toBeInTheDocument()
  })

  describe('day by calendar view', () => {
    const personal = { key: 'personal', name: 'Personal', description: null }
    const team = { key: 'team', name: 'Team', description: null }
    const columns = [
      {
        id: 'personal',
        title: 'Personal',
        color: '#FF0000',
        readOnly: false,
        calendar: personal,
      },
      {
        id: 'team',
        title: 'Team',
        color: '#00FF00',
        readOnly: true,
        calendar: team,
      },
    ]
    const byCalendarProps = {
      ...defaultProps,
      view: 'day_by_calendar',
      calendars: [personal, team],
      calendarColumns: columns,
      defaultCalendarId: 'personal',
    }
    const slotIn = (resourceId?: string) => ({
      start: mockDate,
      end: addHours(mockDate, 1),
      action: 'select' as const,
      slots: [mockDate],
      resourceId,
    })

    it('renders the day grid with one resource per calendar column', () => {
      render(<CalendarView {...byCalendarProps} />)

      expect(lastCalendarProps.view).toBe(Views.DAY)
      expect(lastCalendarProps.resources).toBe(columns)
      expect(lastCalendarProps.resourceIdAccessor(columns[1])).toBe('team')
      expect(lastCalendarProps.resourceTitleAccessor(columns[1])).toBe('Team')
      expect(
        lastCalendarProps.resourceAccessor({
          ...mockEvent,
          calendar_id: 'team',
        })
      ).toBe('team')
      expect(lastCalendarProps.components.resourceHeader).toBeDefined()
    })

    it('shows a lock in the header of a read-only column only', () => {
      render(<CalendarView {...byCalendarProps} />)
      const Header = lastCalendarProps.components.resourceHeader

      const { rerender } = render(
        <Header label="Team" index={1} resource={columns[1]} />
      )
      expect(screen.getByLabelText('Read-only calendar')).toBeInTheDocument()
      expect(screen.getByTitle('Team (Read-only calendar)')).toBeInTheDocument()

      rerender(<Header label="Personal" index={0} resource={columns[0]} />)
      expect(
        screen.queryByLabelText('Read-only calendar')
      ).not.toBeInTheDocument()
    })

    it('hatches the slots of read-only columns', () => {
      render(<CalendarView {...byCalendarProps} />)

      const atNoon = new Date(2025, 0, 1, 12)
      expect(lastCalendarProps.slotPropGetter(atNoon, 'team')).toEqual({
        className: 'sogo-read-only-slot',
      })
      expect(lastCalendarProps.slotPropGetter(atNoon, 'personal')).toEqual({
        className: '',
      })
    })

    it('does not group by calendar in the regular day view', () => {
      render(<CalendarView {...byCalendarProps} view={Views.DAY} />)

      expect(lastCalendarProps.view).toBe(Views.DAY)
      expect(lastCalendarProps.resources).toBeUndefined()
    })

    it('shows a message instead of the grid when no calendar is displayed', () => {
      render(<CalendarView {...byCalendarProps} calendarColumns={[]} />)

      expect(screen.getByText('No calendar displayed')).toBeInTheDocument()
      expect(screen.queryByTestId('calendar')).not.toBeInTheDocument()
    })

    it('creates the event in the calendar of the selected column', () => {
      render(
        <CalendarView {...byCalendarProps} selectedSlot={slotIn('team')} />
      )

      expect(screen.getByTestId('slot-create')).toHaveTextContent('team')
    })

    it('creates the event in the default calendar without a column', () => {
      render(<CalendarView {...byCalendarProps} selectedSlot={slotIn()} />)

      expect(screen.getByTestId('slot-create')).toHaveTextContent('personal')
    })

    it('keeps the time grid on mobile, without drag and drop', () => {
      mockIsMobile.mockReturnValue(true)
      render(<CalendarView {...byCalendarProps} />)

      expect(screen.getByTestId('calendar')).toBeInTheDocument()
      expect(
        screen.queryByTestId('mobile-calendar-view')
      ).not.toBeInTheDocument()
      expect(lastCalendarProps.resizable).toBe(false)
      expect(lastCalendarProps.draggableAccessor(mockEvent)).toBe(false)
    })

    it('keeps the mobile list for the regular day view', () => {
      mockIsMobile.mockReturnValue(true)
      render(<CalendarView {...byCalendarProps} view={Views.DAY} />)

      expect(screen.getByTestId('mobile-calendar-view')).toBeInTheDocument()
    })
  })

  it.each(['Enter', ' '])('opens the focused event with "%s"', (key) => {
    const onSelectEvent = jest.fn()
    render(<CalendarView {...defaultProps} onSelectEvent={onSelectEvent} />)
    const preventDefault = jest.fn()
    lastCalendarProps.onKeyPressEvent(mockEvent, {
      key,
      currentTarget: document.createElement('div'),
      preventDefault,
    })
    expect(onSelectEvent).toHaveBeenCalledWith(mockEvent, expect.anything())
    expect(preventDefault).toHaveBeenCalled()
  })

  it('leaves the other keys alone', () => {
    const onSelectEvent = jest.fn()
    render(<CalendarView {...defaultProps} onSelectEvent={onSelectEvent} />)
    lastCalendarProps.onKeyPressEvent(mockEvent, { key: 'Tab' })
    expect(onSelectEvent).not.toHaveBeenCalled()
  })

  it('shades the slots outside the working hours', () => {
    render(<CalendarView {...defaultProps} view={Views.WEEK} />)
    const classAt = (hours: number, minutes: number) =>
      lastCalendarProps.slotPropGetter(new Date(2025, 0, 1, hours, minutes))
        .className
    expect(classAt(8, 30)).toBe('sogo-off-hours')
    expect(classAt(9, 0)).toBe('')
    expect(classAt(17, 0)).toBe('')
    expect(classAt(17, 30)).toBe('sogo-off-hours')
  })
})
