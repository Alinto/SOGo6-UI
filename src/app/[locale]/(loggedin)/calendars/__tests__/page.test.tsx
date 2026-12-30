import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const mockDispatch = jest.fn()
let mockLoadError: 'calendars' | 'events' | null = null
const mockRetryLoad = jest.fn()
let mockView = 'month'
const mockHandleEventDrop = jest.fn()
const mockHandleSelectSlot = jest.fn()
const mockCalendars = [
  { key: 'personal', name: 'Personal', description: null },
  {
    key: 'weather',
    name: 'Weather',
    description: null,
    source_type: 'subscription',
  },
]
// Last props received by the calendar view mock.
let lastCalendarViewProps: Record<string, any> = {}

// Mock next-intl
jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string) => key,
}))

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (
    selector: (state: {
      calendarUi: { createEventRequested: boolean }
      auth: { user: null }
    }) => unknown
  ) =>
    selector({
      calendarUi: { createEventRequested: false },
      auth: { user: null },
    }),
}))

// Mock calendar hooks
jest.mock('@/features/calendars/hooks/useCalendarState', () => ({
  useCalendarState: () => ({
    view: mockView,
    date: new Date('2026-01-19'),
    events: [],
    selectedSlot: null,
    calendarColorMap: {},
    defaultColor: '#3b82f6',
    timezone: 'UTC',
    handleViewChange: jest.fn(),
    navigateToPrevious: jest.fn(),
    navigateToToday: jest.fn(),
    navigateToNext: jest.fn(),
    setSelectedSlot: jest.fn(),
    handleNavigate: jest.fn(),
    handleSelectSlot: mockHandleSelectSlot,
    handleCreateEvent: jest.fn(),
    handleDeleteEvent: jest.fn(),
    handleEventDrop: mockHandleEventDrop,
    handleEventResize: jest.fn(),
    setTimezone: jest.fn(),
    calendarsData: mockCalendars,
    defaultCalendar: mockCalendars[0],
    loadError: mockLoadError,
    retryLoad: mockRetryLoad,
  }),
}))

jest.mock('@/features/calendars/hooks/useCalendarVisibility', () => ({
  useCalendarVisibility: () => ({
    isCalendarVisible: jest.fn(() => true),
  }),
}))

// Mock useMediaQuery
jest.mock('@/hooks/useMediaQuery', () => ({
  useIsMobile: () => false,
}))

// Mock CalendarToolbar component
jest.mock('@/features/calendars/components/calendar-toolbar', () => ({
  CalendarToolbar: () => <div data-testid="calendar-toolbar">Toolbar</div>,
}))

// The label filter reminder has its own tests.
jest.mock('@/features/calendars/components/labels/active-label-filter', () => ({
  __esModule: true,
  default: () => null,
}))

// Mock lazy calendar view (page imports calendar-view-lazy, not calendar-view directly)
jest.mock('@/features/calendars/components/calendar-view-lazy', () => ({
  LazyCalendarView: (props: Record<string, any>) => {
    lastCalendarViewProps = props
    return <div data-testid="calendar-view">Calendar View</div>
  },
}))

const mockDeleteCalendarEventUnwrap = jest.fn().mockResolvedValue(undefined)
const mockDeleteCalendarEvent = jest.fn(() => ({
  unwrap: mockDeleteCalendarEventUnwrap,
}))

jest.mock('@/features/calendars', () => {
  const actual = jest.requireActual<typeof import('@/features/calendars')>(
    '@/features/calendars'
  )
  return {
    ...actual,
    useGetCalendarEventByIdQuery: () => ({
      data: undefined,
      isFetching: false,
      isSuccess: false,
    }),
    useDeleteCalendarEventMutation: () => [
      mockDeleteCalendarEvent,
      { isLoading: false },
    ],
    useUpdateCalendarEventMutation: () => [
      jest.fn(() => ({ unwrap: () => Promise.resolve(undefined) })),
      { isLoading: false },
    ],
  }
})

import CalendarPage from '../page'

describe('CalendarPage', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockLoadError = null
    mockView = 'month'
    lastCalendarViewProps = {}
  })
  it('should render without crashing', () => {
    const { container } = render(<CalendarPage />)
    expect(container).toBeInTheDocument()
  })

  it('should render the page layout with correct classes', () => {
    const { container } = render(<CalendarPage />)
    const layout = container.querySelector(
      'div.flex.h-full.w-full.flex-col.overflow-hidden'
    )
    expect(layout).toBeInTheDocument()
    expect(layout).toHaveClass(
      'flex',
      'h-full',
      'w-full',
      'flex-col',
      'overflow-hidden'
    )
  })

  it('should render CalendarToolbar', () => {
    const { getByTestId } = render(<CalendarPage />)
    expect(getByTestId('calendar-toolbar')).toBeInTheDocument()
  })

  it('should render CalendarView in flex-1 container', () => {
    const { getByTestId, container } = render(<CalendarPage />)
    expect(getByTestId('calendar-view')).toBeInTheDocument()

    // Verify it's wrapped in flex-1 container
    const viewContainer = container.querySelector('.flex-1')
    expect(viewContainer).toBeInTheDocument()
  })

  it('should have correct layout structure', () => {
    const { container } = render(<CalendarPage />)

    const layout = container.querySelector(
      'div.flex.h-full.w-full.flex-col.overflow-hidden'
    )
    expect(layout?.children.length).toBe(2)

    const toolbarWrapper = layout?.children[0]
    expect(toolbarWrapper).toHaveClass('shrink-0')

    const viewWrapper = layout?.children[1]
    expect(viewWrapper).toHaveClass('flex-1', 'overflow-hidden')
  })

  it('shows no load error by default', () => {
    render(<CalendarPage />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the events load error with a retry button', async () => {
    mockLoadError = 'events'
    render(<CalendarPage />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'load_error.events.string'
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'load_error.retry.string' })
    )
    expect(mockRetryLoad).toHaveBeenCalledTimes(1)
  })

  describe('day by calendar view', () => {
    const event = { id: 'e1', calendar_id: 'personal', title: 'Standup' }
    const slotIn = (resourceId?: string) => ({
      start: new Date('2026-01-19T09:00:00Z'),
      end: new Date('2026-01-19T10:00:00Z'),
      slots: [],
      action: 'select',
      resourceId,
    })

    beforeEach(() => {
      mockView = 'day_by_calendar'
    })

    it('passes one column per displayed calendar', () => {
      render(<CalendarPage />)

      expect(
        lastCalendarViewProps.calendarColumns.map(
          (column: { id: string }) => column.id
        )
      ).toEqual(['personal', 'weather'])
    })

    it('refuses a drop in another calendar column with a notification', () => {
      render(<CalendarPage />)
      lastCalendarViewProps.onEventDrop({ event, resourceId: 'weather' })

      expect(mockHandleEventDrop).not.toHaveBeenCalled()
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({
            type: 'info',
            title: 'calendar_event_other_calendar_drop.title.string',
          }),
        })
      )
    })

    it('moves an event within its own column', () => {
      render(<CalendarPage />)
      const args = { event, resourceId: 'personal' }
      lastCalendarViewProps.onEventDrop(args)

      expect(mockHandleEventDrop).toHaveBeenCalledWith(args)
      expect(mockDispatch).not.toHaveBeenCalled()
    })

    it('creates an event from a writable calendar column', () => {
      render(<CalendarPage />)
      const slot = slotIn('personal')
      lastCalendarViewProps.onSelectSlot(slot)

      expect(mockHandleSelectSlot).toHaveBeenCalledWith(slot)
    })

    it('explains why a slot in a read-only calendar column creates nothing', () => {
      render(<CalendarPage />)
      lastCalendarViewProps.onSelectSlot(slotIn('weather'))

      expect(mockHandleSelectSlot).not.toHaveBeenCalled()
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({
            type: 'info',
            title: 'calendar_event_read_only_calendar.title.string',
          }),
        })
      )
    })

    it('does not notify for a read-only default calendar outside columns', () => {
      mockView = 'month'
      render(<CalendarPage />)
      lastCalendarViewProps.onSelectSlot(slotIn())

      expect(mockHandleSelectSlot).toHaveBeenCalled()
      expect(mockDispatch).not.toHaveBeenCalled()
    })
  })
})
