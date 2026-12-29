import '@testing-library/jest-dom'
import {
  act,
  renderHook as renderHookBase,
  waitFor,
} from '@testing-library/react'
import { Views } from 'react-big-calendar'

const mockUpdateCalendarEvent = jest.fn(() => ({
  unwrap: () => Promise.resolve({ data: {} }),
}))

jest.mock('@/features/calendars', () => ({
  useGetCalendarsQuery: jest.fn(),
  useGetEventsQuery: jest.fn(),
  useCreateCalendarEventMutation: jest.fn(() => [jest.fn()]),
  useUpdateCalendarEventMutation: jest.fn(() => [mockUpdateCalendarEvent]),
  useDeleteCalendarEventMutation: jest.fn(() => [jest.fn()]),
}))

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string) => key,
}))

jest.mock('sonner', () => ({ toast: { success: jest.fn() } }))

const mockPreferenceLabels = [
  { name: 'CAL_MEETING', color: '#7367f0', is_default: true },
]
let mockLabelsLoaded = true
jest.mock('@/features/calendars/hooks/use-calendar-label-options', () => ({
  useCalendarLabelOptions: () => ({
    labels: mockPreferenceLabels,
    isFetching: false,
    isLoaded: mockLabelsLoaded,
  }),
}))

import { useGetCalendarsQuery, useGetEventsQuery } from '@/features/calendars'
import calendarUiReducer, {
  toggleLabelFilter,
} from '@/features/calendars/store/calendar-ui-slice'
import { configureStore } from '@reduxjs/toolkit'
import { createElement, type ReactNode } from 'react'
import { Provider } from 'react-redux'
import { toast } from 'sonner'
import { useCalendarState } from '../useCalendarState'

/** The view, the shown day and the label filter live in the store. */
function renderHook<T>(callback: () => T, labelFilter: string[] = []) {
  const store = configureStore({
    reducer: {
      calendarUi: calendarUiReducer,
      auth: () => ({ user: { email: 'me@example.com' } }),
    },
  })
  labelFilter.forEach((name) => store.dispatch(toggleLabelFilter(name)))
  const rendered = renderHookBase(callback, {
    wrapper: ({ children }: { children: ReactNode }) =>
      createElement(Provider, { store, children }),
  })
  return { ...rendered, store }
}

const mockUseGetCalendarsQuery = useGetCalendarsQuery as jest.Mock
const mockUseGetEventsQuery = useGetEventsQuery as jest.Mock

describe('useCalendarState', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    window.localStorage.clear()
    mockLabelsLoaded = true
    mockUseGetCalendarsQuery.mockReturnValue({
      data: [{ id: 'k1', key: 'k1', name: 'A', description: null }],
    })
    mockUseGetEventsQuery.mockReturnValue({
      data: undefined,
      currentData: undefined,
      isLoading: false,
    })
  })

  describe('initial state', () => {
    it('defaults to week view', () => {
      const { result } = renderHook(() => useCalendarState())
      expect(result.current.view).toBe(Views.WEEK)
    })

    it('exposes handleNavigate and updates date', () => {
      const { result } = renderHook(() => useCalendarState())
      const next = new Date('2020-01-15T12:00:00Z')
      act(() => {
        result.current.handleNavigate(next)
      })
      expect(result.current.date.getTime()).toBe(next.getTime())
    })
  })

  describe('label filter', () => {
    it('sends no categories without a filter', () => {
      renderHook(() => useCalendarState())
      const args = mockUseGetEventsQuery.mock.calls[0][0]
      expect(args).not.toHaveProperty('categories')
    })

    it('sends the filtered labels', () => {
      renderHook(() => useCalendarState(), ['CAL_MEETING', 'Perso'])
      const args = mockUseGetEventsQuery.mock.calls[0][0]
      expect(args.categories).toEqual(['CAL_MEETING', 'Perso'])
    })

    it('keeps in the filter only the labels of the preferences', () => {
      const { store } = renderHook(
        () => useCalendarState(),
        ['CAL_MEETING', 'Perso']
      )
      expect(store.getState().calendarUi.labelFilter).toEqual(['CAL_MEETING'])
    })

    it('leaves the filter alone until the preferences are loaded', () => {
      mockLabelsLoaded = false
      const { store } = renderHook(() => useCalendarState(), ['Perso'])
      expect(store.getState().calendarUi.labelFilter).toEqual(['Perso'])
    })
  })

  it('opens on the last view used on this device', () => {
    const first = renderHook(() => useCalendarState())
    act(() => first.result.current.handleViewChange(Views.MONTH))
    first.unmount()

    const { result } = renderHook(() => useCalendarState())
    expect(result.current.view).toBe(Views.MONTH)
  })

  it('puts a moved event back with "Undo"', async () => {
    const event = {
      id: 'e1',
      key: 'e1',
      calendar_id: 'k1',
      title: 'E',
      all_day: false,
      date_start: '2020-01-10T10:00:00.000Z',
      date_end: '2020-01-10T11:00:00.000Z',
    }
    mockUseGetEventsQuery.mockReturnValue({
      currentData: [event],
      isLoading: false,
    })
    const { result } = renderHook(() => useCalendarState())
    await waitFor(() => expect(result.current.events).toHaveLength(1))
    act(() => {
      result.current.handleEventDrop({
        event: result.current.events[0],
        start: new Date('2020-01-11T10:00:00.000Z'),
        end: new Date('2020-01-11T11:00:00.000Z'),
        isAllDay: false,
      } as Parameters<typeof result.current.handleEventDrop>[0])
    })
    await waitFor(() => expect(toast.success).toHaveBeenCalled())

    const options = jest.mocked(toast.success).mock.calls[0][1] as unknown as {
      action: { onClick: () => void }
    }
    act(() => options.action.onClick())

    expect(result.current.events[0].date_start).toBe(event.date_start)
    expect(mockUpdateCalendarEvent).toHaveBeenLastCalledWith({
      eventKey: 'e1',
      body: {
        date_start: event.date_start,
        date_end: event.date_end,
        all_day: false,
      },
      silentSuccess: true,
    })
  })

  describe('handleSelectSlot', () => {
    it('records slot selection', () => {
      const { result } = renderHook(() => useCalendarState())
      const slot = {
        start: new Date('2020-01-10T09:00:00Z'),
        end: new Date('2020-01-10T10:00:00Z'),
        slots: [],
        action: 'click' as const,
      }
      act(() => {
        result.current.handleSelectSlot(slot)
      })
      expect(result.current.selectedSlot).toEqual(slot)
    })
  })

  describe('events from query', () => {
    it('maps fetched events when calendars and data exist', async () => {
      mockUseGetCalendarsQuery.mockReturnValue({
        data: [{ id: 'k1', key: 'k1', name: 'A', description: null }],
      })
      mockUseGetEventsQuery.mockReturnValue({
        data: [
          {
            id: 'e1',
            calendar_id: 'k1',
            title: 'E',
            all_day: false,
            date_start: '2020-01-10T10:00:00.000Z',
            date_end: '2020-01-10T11:00:00.000Z',
            created_at: '2020-01-01T00:00:00.000Z',
            updated_at: '2020-01-01T00:00:00.000Z',
          },
        ],
        currentData: [
          {
            id: 'e1',
            calendar_id: 'k1',
            title: 'E',
            all_day: false,
            date_start: '2020-01-10T10:00:00.000Z',
            date_end: '2020-01-10T11:00:00.000Z',
            created_at: '2020-01-01T00:00:00.000Z',
            updated_at: '2020-01-01T00:00:00.000Z',
          },
        ],
        isLoading: false,
      })
      const { result } = renderHook(() => useCalendarState())
      await waitFor(() => {
        expect(result.current.events.length).toBe(1)
      })
      expect(result.current.events[0].title).toBe('E')
    })
  })

  describe('handleEventDrop', () => {
    it('optimistically moves the event and PATCHes with silentSuccess', async () => {
      mockUseGetEventsQuery.mockReturnValue({
        currentData: [
          {
            id: 'e1',
            key: 'e1',
            calendar_id: 'k1',
            title: 'E',
            all_day: false,
            date_start: '2020-01-10T10:00:00.000Z',
            date_end: '2020-01-10T11:00:00.000Z',
          },
        ],
        isLoading: false,
      })

      const { result } = renderHook(() => useCalendarState())
      await waitFor(() => {
        expect(result.current.events).toHaveLength(1)
      })

      const nextStart = new Date('2020-01-11T10:00:00.000Z')
      const nextEnd = new Date('2020-01-11T11:00:00.000Z')

      act(() => {
        result.current.handleEventDrop({
          event: result.current.events[0],
          start: nextStart,
          end: nextEnd,
          isAllDay: false,
        } as Parameters<typeof result.current.handleEventDrop>[0])
      })

      expect(result.current.events[0].date_start).toBe(nextStart.toISOString())
      expect(mockUpdateCalendarEvent).toHaveBeenCalledWith({
        eventKey: 'e1',
        body: expect.objectContaining({
          date_start: nextStart.toISOString(),
          date_end: nextEnd.toISOString(),
          all_day: false,
        }),
        silentSuccess: true,
      })
    })

    it('saves nothing when the event is dropped where it was', async () => {
      mockUseGetEventsQuery.mockReturnValue({
        currentData: [
          {
            id: 'e1',
            key: 'e1',
            calendar_id: 'k1',
            title: 'E',
            all_day: false,
            date_start: '2020-01-10T10:00:00.000Z',
            date_end: '2020-01-10T11:00:00.000Z',
          },
        ],
        isLoading: false,
      })
      const { result } = renderHook(() => useCalendarState())
      await waitFor(() => expect(result.current.events).toHaveLength(1))
      mockUpdateCalendarEvent.mockClear()

      const [event] = result.current.events
      act(() => {
        result.current.handleEventDrop({
          event,
          start: event.start,
          end: event.end,
          isAllDay: false,
        } as Parameters<typeof result.current.handleEventDrop>[0])
      })
      expect(mockUpdateCalendarEvent).not.toHaveBeenCalled()
    })

    it('rolls the event back when the server refuses the move', async () => {
      mockUpdateCalendarEvent.mockImplementationOnce(() => ({
        unwrap: () => Promise.reject(new Error('refused')),
      }))
      mockUseGetEventsQuery.mockReturnValue({
        currentData: [
          {
            id: 'e1',
            key: 'e1',
            calendar_id: 'k1',
            title: 'E',
            all_day: false,
            date_start: '2020-01-10T10:00:00.000Z',
            date_end: '2020-01-10T11:00:00.000Z',
          },
        ],
        isLoading: false,
      })

      const { result } = renderHook(() => useCalendarState())
      await waitFor(() => {
        expect(result.current.events).toHaveLength(1)
      })

      act(() => {
        result.current.handleEventDrop({
          event: result.current.events[0],
          start: new Date('2020-01-11T10:00:00.000Z'),
          end: new Date('2020-01-11T11:00:00.000Z'),
          isAllDay: false,
        } as Parameters<typeof result.current.handleEventDrop>[0])
      })

      await waitFor(() => {
        expect(result.current.events[0].date_start).toBe(
          '2020-01-10T10:00:00.000Z'
        )
      })
    })

    it('converts the dropped wall-clock time from the display timezone', async () => {
      mockUseGetEventsQuery.mockReturnValue({
        currentData: [
          {
            id: 'e1',
            key: 'e1',
            calendar_id: 'k1',
            title: 'E',
            all_day: false,
            date_start: '2020-01-10T01:00:00.000Z',
            date_end: '2020-01-10T02:00:00.000Z',
          },
        ],
        isLoading: false,
      })

      const { result } = renderHook(() => useCalendarState())
      act(() => {
        result.current.setTimezone('Asia/Tokyo')
      })
      await waitFor(() => {
        expect(result.current.events).toHaveLength(1)
      })
      // 01:00Z is shown at 10:00 in Tokyo, whatever the browser timezone.
      expect(result.current.events[0].start.getHours()).toBe(10)

      act(() => {
        result.current.handleEventDrop({
          event: result.current.events[0],
          start: new Date(2020, 0, 11, 10, 0),
          end: new Date(2020, 0, 11, 11, 0),
          isAllDay: false,
        } as Parameters<typeof result.current.handleEventDrop>[0])
      })

      expect(mockUpdateCalendarEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          body: expect.objectContaining({
            date_start: '2020-01-11T01:00:00.000Z',
            date_end: '2020-01-11T02:00:00.000Z',
          }),
        })
      )
    })

    it('shows and moves all-day events on their UTC calendar day', async () => {
      mockUseGetEventsQuery.mockReturnValue({
        currentData: [
          {
            id: 'e1',
            key: 'e1',
            calendar_id: 'k1',
            title: 'Day off',
            all_day: true,
            date_start: '2020-01-10T00:00:00.000Z',
            date_end: '2020-01-11T00:00:00.000Z',
          },
        ],
        isLoading: false,
      })

      const { result } = renderHook(() => useCalendarState())
      await waitFor(() => {
        expect(result.current.events).toHaveLength(1)
      })
      expect(result.current.events[0].start.getDate()).toBe(10)
      expect(result.current.events[0].start.getHours()).toBe(0)

      act(() => {
        result.current.handleEventDrop({
          event: result.current.events[0],
          start: new Date(2020, 0, 12),
          end: new Date(2020, 0, 13),
          isAllDay: true,
        } as Parameters<typeof result.current.handleEventDrop>[0])
      })

      expect(mockUpdateCalendarEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          body: expect.objectContaining({
            date_start: '2020-01-12T00:00:00.000Z',
            date_end: '2020-01-13T00:00:00.000Z',
            all_day: true,
          }),
        })
      )
    })
  })

  describe('load errors', () => {
    const event = {
      id: 'e1',
      key: 'e1',
      calendar_id: 'k1',
      title: 'E',
      all_day: false,
      date_start: '2020-01-10T10:00:00.000Z',
      date_end: '2020-01-10T11:00:00.000Z',
    }

    it('reports a calendars load error and retries it', () => {
      const refetchCalendars = jest.fn()
      mockUseGetCalendarsQuery.mockReturnValue({
        data: undefined,
        isError: true,
        refetch: refetchCalendars,
      })

      const { result } = renderHook(() => useCalendarState())

      expect(result.current.loadError).toBe('calendars')
      act(() => {
        result.current.retryLoad()
      })
      expect(refetchCalendars).toHaveBeenCalledTimes(1)
    })

    it('drops the previous range events when the events request fails', async () => {
      const refetchEvents = jest.fn()
      mockUseGetEventsQuery.mockReturnValue({
        currentData: [event],
        isError: false,
        refetch: refetchEvents,
      })
      const { result, rerender } = renderHook(() => useCalendarState())
      await waitFor(() => {
        expect(result.current.events).toHaveLength(1)
      })
      expect(result.current.loadError).toBeFalsy()

      mockUseGetEventsQuery.mockReturnValue({
        currentData: undefined,
        isError: true,
        refetch: refetchEvents,
      })
      act(() => {
        result.current.navigateToNext()
      })
      rerender()

      await waitFor(() => {
        expect(result.current.events).toHaveLength(0)
      })
      expect(result.current.loadError).toBe('events')
      act(() => {
        result.current.retryLoad()
      })
      expect(refetchEvents).toHaveBeenCalledTimes(1)
    })
  })

  describe('day by calendar view', () => {
    const selectDayByCalendar = (
      result: { current: ReturnType<typeof useCalendarState> },
      date: Date
    ) => {
      act(() => {
        result.current.handleViewChange('day_by_calendar')
        result.current.handleNavigate(date)
      })
    }

    it('moves one day at a time like the day view', () => {
      const { result } = renderHook(() => useCalendarState())
      selectDayByCalendar(result, new Date(2026, 11, 2, 12))

      act(() => {
        result.current.navigateToNext()
      })
      expect(result.current.date.getDate()).toBe(3)

      act(() => {
        result.current.navigateToPrevious()
      })
      act(() => {
        result.current.navigateToPrevious()
      })
      expect(result.current.date.getDate()).toBe(1)
    })

    it('loads the same range as the day view, with a timezone margin', () => {
      const { result } = renderHook(() => useCalendarState())
      selectDayByCalendar(result, new Date(2026, 11, 2, 12))

      // Day ±1, plus one day each side for the display timezone.
      const lastArgs = mockUseGetEventsQuery.mock.calls.at(-1)?.[0]
      expect(new Date(lastArgs.startDate)).toEqual(new Date(2026, 10, 30))
      expect(new Date(lastArgs.endDate)).toEqual(
        new Date(2026, 11, 4, 23, 59, 59, 999)
      )
    })
  })

  describe('month view', () => {
    const selectMonth = (
      result: { current: ReturnType<typeof useCalendarState> },
      date: Date
    ) => {
      act(() => {
        result.current.handleViewChange(Views.MONTH)
        result.current.handleNavigate(date)
      })
    }

    it('goes from 31 January to February, not March', () => {
      const { result } = renderHook(() => useCalendarState())
      selectMonth(result, new Date(2027, 0, 31, 12))

      act(() => {
        result.current.navigateToNext()
      })
      expect(result.current.date.getMonth()).toBe(1)
      expect(result.current.date.getDate()).toBe(28)
    })

    it('goes from 31 March back to February', () => {
      const { result } = renderHook(() => useCalendarState())
      selectMonth(result, new Date(2027, 2, 31, 12))

      act(() => {
        result.current.navigateToPrevious()
      })
      expect(result.current.date.getMonth()).toBe(1)
    })

    it('loads the days of the adjacent months shown in the grid', () => {
      const { result } = renderHook(() => useCalendarState())
      selectMonth(result, new Date(2026, 11, 15, 12))

      // 1 Dec − 6 days − 1 day margin, 31 Dec + 6 days + 1 day margin.
      const lastArgs = mockUseGetEventsQuery.mock.calls.at(-1)?.[0]
      const start = new Date(lastArgs.startDate)
      const end = new Date(lastArgs.endDate)
      expect(start).toEqual(new Date(2026, 10, 24))
      expect(end).toEqual(new Date(2027, 0, 7, 23, 59, 59, 999))
      // Within the backend limit (45 days).
      expect(end.getTime() - start.getTime()).toBeLessThan(
        45 * 24 * 60 * 60 * 1000
      )
    })
  })
})
