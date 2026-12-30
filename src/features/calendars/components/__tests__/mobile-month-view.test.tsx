jest.mock('@/lib/i18n/date-locales', () => {
  const { enUS } = require('date-fns/locale/en-US')
  return {
    getDateFnsLocale: () => enUS,
  }
})

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string) => {
    const translations: Record<string, string> = {
      'today.string': 'Today',
      'hasEvents.string': 'Has events',
    }
    return translations[key] || key
  },
}))

import type { CalendarEvent } from '@/features/calendars'
import { fireEvent, render, screen } from '@testing-library/react'
import { MobileMonthView } from '../mobile-month-view'

describe('MobileMonthView', () => {
  const mockOnDateSelect = jest.fn()

  // Helper to create complete mock events
  const createMockEvent = (
    overrides = {}
  ): CalendarEvent & { start: Date; end: Date } => ({
    id: '1',
    title: 'Test Event',
    start: new Date('2026-01-19T10:00:00'),
    end: new Date('2026-01-19T11:00:00'),
    calendar_id: 'cal1',
    all_day: false,
    created_at: '2026-01-19T09:00:00',
    updated_at: '2026-01-19T09:00:00',
    description: '',
    location: '',
    status: 'confirmed',
    transparency: 'opaque',
    ...overrides,
  })

  const defaultProps = {
    date: new Date(2026, 0, 19),
    events: [],
    onDateSelect: mockOnDateSelect,
    calendarColorMap: {},
    defaultColor: '#3b82f6',
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('leaves the month navigation to the toolbar', () => {
    render(<MobileMonthView {...defaultProps} />)
    // Five weeks of days in January 2026 (Sunday first), nothing else.
    expect(screen.getAllByRole('button')).toHaveLength(35)
  })

  it('should render weekday headers', () => {
    const { container } = render(<MobileMonthView {...defaultProps} />)
    // Should have 7 weekday headers
    const headers = container.querySelectorAll('.text-muted-foreground.text-xs')
    expect(headers.length).toBeGreaterThanOrEqual(7)
  })

  it('should highlight selected date', () => {
    const { container } = render(<MobileMonthView {...defaultProps} />)
    const dayButtons = container.querySelectorAll('button')
    // The day number might be wrapped in a span, so check textContent includes '19'
    const selectedDay = Array.from(dayButtons).find(
      (btn) => btn.textContent?.includes('19') && !btn.disabled
    )
    expect(selectedDay).toBeDefined()
  })

  it('should call onDateSelect when clicking a day', () => {
    const { container } = render(<MobileMonthView {...defaultProps} />)
    const dayButtons = container.querySelectorAll('button')
    // Click on day 15 (should be in current month)
    const dayButton = Array.from(dayButtons).find(
      (btn) => btn.textContent === '15' && !btn.disabled
    )
    if (dayButton) {
      fireEvent.click(dayButton)
      expect(mockOnDateSelect).toHaveBeenCalled()
    }
  })

  it('should show event indicators on days with events', () => {
    const propsWithEvents = {
      ...defaultProps,
      events: [createMockEvent()],
    }
    render(<MobileMonthView {...propsWithEvents} />)

    expect(screen.getAllByTestId('day-event-dot')).toHaveLength(1)
  })

  it('names each day, with its number of events', () => {
    render(<MobileMonthView {...defaultProps} events={[createMockEvent()]} />)

    expect(
      screen.getByRole('button', {
        name: 'Monday, January 19, 2026, weekView.eventsCount.string',
        pressed: true,
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Tuesday, January 20, 2026' })
    ).toBeInTheDocument()
  })
})
