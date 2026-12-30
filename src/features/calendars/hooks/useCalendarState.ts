'use client'

import {
  useCreateCalendarEventMutation,
  useDeleteCalendarEventMutation,
  useGetCalendarsQuery,
  useGetEventsQuery,
  useUpdateCalendarEventMutation,
  type Calendar,
  type CalendarEvent,
  type CalendarEventCreateBody,
  type CalendarEventUpdateBody,
} from '@/features/calendars'
import { DEFAULT_CALENDAR_COLOR } from '@/features/calendars/calendars-types'
import { useCalendarLabelOptions } from '@/features/calendars/hooks/use-calendar-label-options'
import {
  resetShownDate,
  retainLabelFilter,
  setShownDate,
} from '@/features/calendars/store/calendar-ui-slice'
import {
  DAY_BY_CALENDAR_VIEW,
  isSingleDayView,
  type CalendarViewMode,
} from '@/features/calendars/utils/calendar-view-mode'
import type { EventDisplayState } from '@/features/calendars/utils/event-appearance'
import { getEventDisplayState } from '@/features/calendars/utils/event-appearance'
import {
  findCalendarByRef,
  getEventPermissions,
} from '@/features/calendars/utils/event-permissions'
import { singleOccurrenceMutationFields } from '@/features/calendars/utils/recurrence-scope-mutation'
import {
  allDayToLocalDate,
  fromWallClock,
  localDateToAllDayIso,
  toWallClock,
} from '@/features/calendars/utils/timezone-wall-clock'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import {
  addDays,
  addMonths,
  endOfDay,
  endOfMonth,
  startOfDay,
  startOfMonth,
} from 'date-fns'
import { useTranslations } from 'next-intl'
import { useEffect, useMemo, useState } from 'react'
import type { SlotInfo } from 'react-big-calendar'
import { Views } from 'react-big-calendar'
import type { EventInteractionArgs } from 'react-big-calendar/lib/addons/dragAndDrop'
import { toast } from 'sonner'
import { useCalendarViewMode } from './use-calendar-view-mode'

/** Days listed by the schedule view, from the selected day. */
const SCHEDULE_DAYS = 30

/** One toast at a time: only the last move can be undone. */
const MOVE_TOAST_ID = 'calendar-event-move'

/** Which request failed: the calendars list, or the events of the shown range. */
export type CalendarLoadError = 'calendars' | 'events' | null

type RBCEvent = CalendarEvent & {
  start: Date
  end: Date
  allDay: boolean
  displayState?: EventDisplayState
}

interface UseCalendarStateReturn {
  view: CalendarViewMode
  date: Date
  events: RBCEvent[]
  selectedSlot: SlotInfo | null
  timezone: string
  calendarsData: Calendar[] | undefined
  calendarColorMap: Record<string, string | undefined>
  defaultColor: string
  defaultCalendar: Calendar | undefined
  loadError: CalendarLoadError
  retryLoad: () => void
  /** Events of the shown range are being fetched. */
  isEventsFetching: boolean

  setView: (_view: CalendarViewMode) => void
  setDate: (_date: Date) => void
  setEvents: (_events: RBCEvent[]) => void
  setSelectedSlot: (_slot: SlotInfo | null) => void
  setTimezone: (_tz: string) => void

  handleNavigate: (_newDate: Date) => void
  handleViewChange: (_newView: CalendarViewMode) => void
  navigateToPrevious: () => void
  navigateToNext: () => void
  navigateToToday: () => void
  handleSelectSlot: (_slotInfo: SlotInfo) => void
  handleCreateEvent: (_data: {
    title: string
    start: string
    end: string
  }) => Promise<void>
  handleUpdateEvent: (
    _event: CalendarEvent,
    _body: CalendarEventUpdateBody
  ) => Promise<void>
  handleDeleteEvent: (_event: CalendarEvent) => Promise<void>
  handleEventDrop: (_args: EventInteractionArgs<RBCEvent>) => void
  handleEventResize: (_args: EventInteractionArgs<RBCEvent>) => void
}

export function useCalendarState(): UseCalendarStateReturn {
  const t = useTranslations('CALENDARS')
  const dispatch = useAppDispatch()
  const userEmail = useAppSelector((state) => state.auth.user?.email)
  const [view, setView] = useCalendarViewMode()
  // In the store: the sidebar month and "Create event" follow this day.
  const shownDate = useAppSelector((state) => state.calendarUi.shownDate)
  const [openedAt] = useState(() => Date.now())
  const date = useMemo(
    () => new Date(shownDate ?? openedAt),
    [openedAt, shownDate]
  )
  const setDate = (next: Date) => {
    dispatch(setShownDate(next.getTime()))
  }
  // Each visit starts on today.
  useEffect(() => {
    return () => {
      dispatch(resetShownDate())
    }
  }, [dispatch])
  const labelFilter = useAppSelector((state) => state.calendarUi.labelFilter)
  const { labels: preferenceLabels, isLoaded: labelsLoaded } =
    useCalendarLabelOptions()
  // A label removed from the preferences leaves the filter: it would keep
  // filtering the events while no longer listed (so no way to uncheck it).
  useEffect(() => {
    if (!labelsLoaded) return
    dispatch(retainLabelFilter(preferenceLabels.map((label) => label.name)))
  }, [dispatch, labelsLoaded, preferenceLabels])
  const [events, setEvents] = useState<RBCEvent[]>([])
  const [selectedSlot, setSelectedSlot] = useState<SlotInfo | null>(null)
  const [timezone, setTimezone] = useState<string>(
    Intl.DateTimeFormat().resolvedOptions().timeZone
  )
  // Remove manual cache management and shouldFetch state

  const {
    data: calendarsData,
    isError: isCalendarsError,
    refetch: refetchCalendars,
  } = useGetCalendarsQuery()
  const [createCalendarEvent] = useCreateCalendarEventMutation()
  const [updateCalendarEvent] = useUpdateCalendarEventMutation()
  const [deleteCalendarEvent] = useDeleteCalendarEventMutation()

  // Create a map of calendar ID to color
  const calendarColorMap = useMemo(() => {
    if (!calendarsData) return {}
    const colorMap: Record<string, string | undefined> = {}
    calendarsData.forEach((cal) => {
      const key = cal.key ?? cal.id
      if (key) colorMap[key] = cal.color || undefined
    })
    return colorMap
  }, [calendarsData])

  // Ranges must stay within backend MAX_EVENT_FETCH_DAYS (31)
  const dateRange = useMemo(() => {
    const start = new Date(date)
    const end = new Date(date)

    switch (isSingleDayView(view) ? Views.DAY : view) {
      case Views.DAY: {
        // ±1 day buffer → 3 days
        start.setDate(start.getDate() - 1)
        end.setDate(end.getDate() + 1)
        break
      }
      case Views.WEEK: {
        // Current week + 1 week buffer on each side → 21 days
        const dayOfWeek = start.getDay()
        start.setDate(start.getDate() - dayOfWeek - 7)
        end.setDate(end.getDate() + (6 - dayOfWeek) + 7)
        break
      }
      case Views.MONTH: {
        // The grid also shows up to 6 days of the months around: load them
        // (31 + 2 × 6 days, plus the timezone margin below: within 45).
        start.setTime(addDays(startOfMonth(start), -6).getTime())
        end.setTime(addDays(endOfMonth(end), 6).getTime())
        break
      }
      case Views.AGENDA:
      default: {
        end.setDate(end.getDate() + SCHEDULE_DAYS)
        break
      }
    }

    // Day bounds are browser-local but the grid shows the display timezone:
    // one more day on each side keeps events near the edges.
    return {
      startDate: startOfDay(addDays(start, -1)).toISOString(),
      endDate: endOfDay(addDays(end, 1)).toISOString(),
    }
  }, [date, view])

  // RTK Query will handle caching and refetching automatically based on query parameters

  const {
    currentData,
    isFetching: isEventsFetching,
    isError: isEventsError,
    refetch: refetchEvents,
  } = useGetEventsQuery(
    {
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      // Absent rather than empty: keeps the cache key of an unfiltered view.
      ...(labelFilter.length > 0 && { categories: labelFilter }),
    },
    {
      skip: !calendarsData?.length,
    }
  )

  // Transform fetched events to have Date objects
  // Recalculate when timezone changes to properly display events in new timezone
  useEffect(() => {
    if (currentData) {
      const transformedEvents: RBCEvent[] = currentData.flatMap((event) => {
        const startDate = event.date_start
        const endDate = event.date_end

        if (!startDate || !endDate) return []

        return [
          {
            ...event,
            id: event.recurrence_id
              ? `${event.key ?? event.uid}-${event.recurrence_id}`
              : (event.key ?? event.id ?? `${event.uid}-${startDate}`),
            calendar_id: event.calendar_id ?? event.calendar_key ?? '',
            date_start: startDate,
            date_end: endDate,
            start: event.all_day
              ? allDayToLocalDate(startDate)
              : toWallClock(startDate, timezone),
            end: event.all_day
              ? allDayToLocalDate(endDate)
              : toWallClock(endDate, timezone),
            allDay: event.all_day ?? false,
            displayState: getEventDisplayState(event, userEmail),
          },
        ]
      })
      setEvents(transformedEvents)
    } else if (isEventsError) {
      // Never leave the events of another range on screen.
      setEvents([])
    }
  }, [currentData, isEventsError, timezone, userEmail])

  const loadError: CalendarLoadError =
    isCalendarsError && !calendarsData
      ? 'calendars'
      : isEventsError
        ? 'events'
        : null

  const retryLoad = () => {
    if (loadError === 'calendars') refetchCalendars()
    // A skipped events query has never started and cannot be refetched.
    else if (loadError === 'events') refetchEvents()
  }

  const defaultCalendar =
    calendarsData?.find((cal: Calendar) => cal.is_default) ?? calendarsData?.[0]
  const defaultColor = defaultCalendar?.color || DEFAULT_CALENDAR_COLOR

  const handleNavigate = (newDate: Date) => {
    setDate(newDate)
  }

  const handleViewChange = (newView: CalendarViewMode) => {
    setView(newView)
  }

  // addMonths clamps to the month end: from 31 Jan, next is 28 Feb, not 3 Mar.
  const shiftDate = (direction: 1 | -1) => {
    switch (view) {
      case Views.MONTH:
        return addMonths(date, direction)
      case Views.WEEK:
        return addDays(date, 7 * direction)
      case Views.DAY:
      case DAY_BY_CALENDAR_VIEW:
        return addDays(date, direction)
      case Views.AGENDA:
        return addDays(date, SCHEDULE_DAYS * direction)
      default:
        return date
    }
  }

  const navigateToPrevious = () => setDate(shiftDate(-1))

  const navigateToNext = () => setDate(shiftDate(1))

  const navigateToToday = () => {
    setDate(new Date())
  }

  const handleSelectSlot = (slotInfo: SlotInfo) => {
    setSelectedSlot(slotInfo)
  }

  const handleCreateEvent = async (data: {
    title: string
    start: string
    end: string
  }) => {
    const calendarKey = defaultCalendar?.key ?? defaultCalendar?.id
    if (!calendarKey) return

    const body: CalendarEventCreateBody = {
      title: data.title,
      date_start: data.start,
      date_end: data.end,
      all_day: false,
    }

    await createCalendarEvent({ calendarKey, body }).unwrap()
    setSelectedSlot(null)
  }

  const handleUpdateEvent = async (
    event: CalendarEvent,
    body: CalendarEventUpdateBody
  ) => {
    const eventKey = event.key ?? event.id ?? event.uid
    if (!eventKey) return

    await updateCalendarEvent({ eventKey, body }).unwrap()
  }

  const handleDeleteEvent = async (event: CalendarEvent) => {
    const eventKey = event.key ?? event.id ?? event.uid
    if (!eventKey) return

    await deleteCalendarEvent(eventKey).unwrap()
    setEvents((currentEvents) =>
      currentEvents.filter(
        (currentEvent) =>
          (currentEvent.key ?? currentEvent.id ?? currentEvent.uid) !== eventKey
      )
    )
  }

  /** Put back the event as it was before a move or a resize. */
  const undoMove = (event: RBCEvent, eventKey: string) => {
    const replaceEvent = (replacement: (current: RBCEvent) => RBCEvent) =>
      setEvents((currentEvents) =>
        currentEvents.map((current) =>
          current.id === event.id ? replacement(current) : current
        )
      )
    let moved: RBCEvent | undefined
    replaceEvent((current) => {
      moved = current
      return event
    })
    updateCalendarEvent({
      eventKey,
      body: {
        date_start: event.date_start,
        date_end: event.date_end,
        all_day: event.all_day ?? false,
      },
      silentSuccess: true,
    })
      .unwrap()
      .catch(() => {
        // The error is notified by RTK Query: show where the event still is.
        replaceEvent((current) => moved ?? current)
      })
  }

  const handleEventMove = (args: EventInteractionArgs<RBCEvent>) => {
    const { event, start, end } = args
    const calendarRef = event.calendar_id ?? event.calendar_key ?? ''
    const sourceCalendar = findCalendarByRef(calendarsData, calendarRef)
    if (!getEventPermissions(event, sourceCalendar).canModify) return

    const allDay =
      (args as EventInteractionArgs<RBCEvent> & { allDay?: boolean }).allDay ??
      event.all_day ??
      false
    const nextStart = new Date(start)
    const nextEnd = new Date(end)
    // Dropped where it was: nothing to save.
    if (
      nextStart.getTime() === event.start.getTime() &&
      nextEnd.getTime() === event.end.getTime() &&
      allDay === (event.all_day ?? false)
    ) {
      return
    }
    // The grid works in wall-clock time of the display timezone (all-day
    // events in local calendar days): convert back to real instants.
    const nextStartIso = allDay
      ? localDateToAllDayIso(nextStart)
      : fromWallClock(nextStart, timezone).toISOString()
    const nextEndIso = allDay
      ? localDateToAllDayIso(nextEnd)
      : fromWallClock(nextEnd, timezone).toISOString()

    setEvents((currentEvents) =>
      currentEvents.map((existingEvent) =>
        existingEvent.id === event.id
          ? {
              ...existingEvent,
              start: nextStart,
              end: nextEnd,
              date_start: nextStartIso,
              date_end: nextEndIso,
              allDay,
              all_day: allDay,
            }
          : existingEvent
      )
    )

    const eventKey = event.key ?? event.id ?? event.uid
    if (!eventKey) return

    const isRecurringOccurrence = Boolean(event.recurrence_id)

    updateCalendarEvent({
      eventKey,
      body: {
        date_start: nextStartIso,
        date_end: nextEndIso,
        all_day: allDay,
        ...singleOccurrenceMutationFields(event.recurrence_id),
      },
      silentSuccess: !isRecurringOccurrence,
    })
      .unwrap()
      .then(() => {
        // A moved occurrence becomes an exception of its series: putting its
        // dates back would not undo that, so nothing is offered for it.
        if (isRecurringOccurrence) return
        toast.success(t('move.done.string', { title: event.title }), {
          id: MOVE_TOAST_ID,
          action: {
            label: t('move.undo.string'),
            onClick: () => undoMove(event, eventKey),
          },
        })
      })
      .catch(() => {
        // Put back this event only: other moves may have succeeded since.
        setEvents((currentEvents) =>
          currentEvents.map((existingEvent) =>
            existingEvent.id === event.id ? event : existingEvent
          )
        )
      })
  }

  const handleEventDrop = (args: EventInteractionArgs<RBCEvent>) => {
    handleEventMove(args)
  }

  const handleEventResize = (args: EventInteractionArgs<RBCEvent>) => {
    handleEventMove(args)
  }

  return {
    view,
    date,
    events,
    selectedSlot,
    timezone,
    calendarsData,
    calendarColorMap,
    defaultColor,
    defaultCalendar,
    loadError,
    retryLoad,
    isEventsFetching,
    setView,
    setDate,
    setEvents,
    setSelectedSlot,
    setTimezone,
    handleNavigate,
    handleViewChange,
    navigateToPrevious,
    navigateToNext,
    navigateToToday,
    handleSelectSlot,
    handleCreateEvent,
    handleUpdateEvent,
    handleDeleteEvent,
    handleEventDrop,
    handleEventResize,
  }
}
