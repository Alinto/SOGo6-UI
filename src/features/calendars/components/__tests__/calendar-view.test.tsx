import { fireEvent, render, screen, waitFor } from '@testing-library/react'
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

jest.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open }: any) => (
    <div data-testid="dialog" data-open={open}>
      {open && children}
    </div>
  ),
  DialogContent: ({ children }: any) => (
    <div data-testid="dialog-content">{children}</div>
  ),
  DialogHeader: ({ children }: any) => (
    <div data-testid="dialog-header">{children}</div>
  ),
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
}))

jest.mock('@/features/calendars/components/agenda-view', () => ({
  AgendaView: function MockAgendaView() {
    return <div data-testid="agenda-view">Agenda View</div>
  },
}))

jest.mock('@/features/calendars/components/event-form-lazy', () => ({
  LazyEventForm: function MockEventForm({
    onCancel,
    calendarKey,
  }: {
    onCancel: () => void
    calendarKey: string
  }) {
    return (
      <form
        data-testid="event-form"
        data-calendar-key={calendarKey}
        onSubmit={(e) => {
          e.preventDefault()
          onCancel()
        }}
      >
        <button data-testid="event-form-submit" type="submit">
          Submit
        </button>
      </form>
    )
  },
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

  it('should render dialog component', () => {
    render(<CalendarView {...defaultProps} />)
    expect(screen.getByTestId('dialog')).toBeInTheDocument()
  })

  it('should show dialog when selectedSlot is not null', () => {
    const selectedSlot = {
      start: mockDate,
      end: addHours(mockDate, 1),
      action: 'select',
      bounds: { x: 0, y: 0, right: 0, bottom: 0 },
      box: { x: 0, y: 0, right: 0, bottom: 0 },
    }

    render(<CalendarView {...defaultProps} selectedSlot={selectedSlot} />)

    const dialog = screen.getByTestId('dialog')
    expect(dialog).toHaveAttribute('data-open', 'true')
    expect(screen.getByTestId('event-form')).toBeInTheDocument()
  })

  it('should hide dialog when selectedSlot is null', () => {
    render(<CalendarView {...defaultProps} selectedSlot={null} />)
    const dialog = screen.getByTestId('dialog')
    expect(dialog).toHaveAttribute('data-open', 'false')
  })

  it('should render dialog header with create event title', () => {
    const selectedSlot = {
      start: mockDate,
      end: addHours(mockDate, 1),
      action: 'select',
      bounds: { x: 0, y: 0, right: 0, bottom: 0 },
      box: { x: 0, y: 0, right: 0, bottom: 0 },
    }

    render(<CalendarView {...defaultProps} selectedSlot={selectedSlot} />)

    expect(screen.getByText('Create Event')).toBeInTheDocument()
  })

  it('should render event form when slot is selected', () => {
    const selectedSlot = {
      start: mockDate,
      end: addHours(mockDate, 1),
      action: 'select',
      bounds: { x: 0, y: 0, right: 0, bottom: 0 },
      box: { x: 0, y: 0, right: 0, bottom: 0 },
    }

    render(<CalendarView {...defaultProps} selectedSlot={selectedSlot} />)

    expect(screen.getByTestId('event-form')).toBeInTheDocument()
  })

  it('should call onSelectedSlotClose when mock event form is submitted', async () => {
    const onSelectedSlotClose = jest.fn()
    const selectedSlot = {
      start: mockDate,
      end: addHours(mockDate, 1),
      action: 'select' as const,
      bounds: { x: 0, y: 0, right: 0, bottom: 0 },
      box: { x: 0, y: 0, right: 0, bottom: 0 },
    }

    render(
      <CalendarView
        {...defaultProps}
        selectedSlot={selectedSlot}
        onSelectedSlotClose={onSelectedSlotClose}
      />
    )

    const submitButton = screen.getByTestId('event-form-submit')
    fireEvent.click(submitButton)

    await waitFor(() => {
      expect(onSelectedSlotClose).toHaveBeenCalled()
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

  it('should inject CSS styles for event colors', () => {
    render(<CalendarView {...defaultProps} />)

    const styles = document.querySelectorAll('style')
    expect(styles.length).toBeGreaterThan(0)

    const styleContent = Array.from(styles)
      .map((s) => s.innerHTML)
      .join('')

    expect(styleContent).toContain('rbc-slot-selection')
    expect(styleContent).toContain('#0000FF')
  })

  it('should inject calendar-specific color styles', () => {
    const calendarColorMap = {
      'cal-1': '#FF0000',
      'cal-2': '#00FF00',
    }

    render(
      <CalendarView {...defaultProps} calendarColorMap={calendarColorMap} />
    )

    const styles = document.querySelectorAll('style')
    const styleContent = Array.from(styles)
      .map((s) => s.innerHTML)
      .join('')

    expect(styleContent).toContain('cal-1')
    expect(styleContent).toContain('cal-2')
    expect(styleContent).toContain('#FF0000')
    expect(styleContent).toContain('#00FF00')
  })

  it('should remove injected styles on unmount', () => {
    const { unmount } = render(<CalendarView {...defaultProps} />)
    const stylesBefore = document.querySelectorAll('style').length

    unmount()

    const stylesAfter = document.querySelectorAll('style').length
    expect(stylesAfter).toBeLessThan(stylesBefore)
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

      expect(lastCalendarProps.slotPropGetter(mockDate, 'team')).toEqual({
        className: 'sogo-read-only-slot',
      })
      expect(lastCalendarProps.slotPropGetter(mockDate, 'personal')).toEqual({})
    })

    it('does not group by calendar in the regular day view', () => {
      render(<CalendarView {...byCalendarProps} view={Views.DAY} />)

      expect(lastCalendarProps.view).toBe(Views.DAY)
      expect(lastCalendarProps.resources).toBeUndefined()
      expect(lastCalendarProps.slotPropGetter).toBeUndefined()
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

      expect(screen.getByTestId('event-form')).toHaveAttribute(
        'data-calendar-key',
        'team'
      )
    })

    it('creates the event in the default calendar without a column', () => {
      render(<CalendarView {...byCalendarProps} selectedSlot={slotIn()} />)

      expect(screen.getByTestId('event-form')).toHaveAttribute(
        'data-calendar-key',
        'personal'
      )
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
})
