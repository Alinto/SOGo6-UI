'use client'

import ShadcnBigCalendar from '@/components/calendar'
import { type Calendar, type CalendarEvent } from '@/features/calendars'
import { CALENDAR_PERIOD_ID } from '@/features/calendars/calendar-constants'
import { AgendaView } from '@/features/calendars/components/agenda-view'
import { MobileCalendarView } from '@/features/calendars/components/mobile-calendar-view'
import { useCloseMoreEventsOnEscape } from '@/features/calendars/hooks/use-close-more-events'
import { useMoreEventsFocus } from '@/features/calendars/hooks/use-more-events-focus'
import { useSlotSelectionGuard } from '@/features/calendars/hooks/use-slot-selection-guard'
import { CalendarNamesContext } from '@/features/calendars/hooks/use-spoken-event'
import { isWholeDaySelection } from '@/features/calendars/utils/all-day-range'
import {
  getEventColumnId,
  type CalendarColumn,
} from '@/features/calendars/utils/calendar-columns'
import {
  DAY_BY_CALENDAR_VIEW,
  isSingleDayView,
  toBigCalendarView,
  type CalendarViewMode,
} from '@/features/calendars/utils/calendar-view-mode'
import {
  getEventDisplayState,
  type EventDisplayState,
} from '@/features/calendars/utils/event-appearance'
import {
  findCalendarByRef,
  getEventPermissions,
} from '@/features/calendars/utils/event-permissions'
import { usesTwelveHourClock } from '@/features/calendars/utils/hour-cycle'
import { newEventMinutes } from '@/features/calendars/utils/new-event-slot'
import { getSharedDay } from '@/features/calendars/utils/shared-day'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { focusIfLost } from '@/lib/a11y/focus'
import { DATE_LOCALES } from '@/lib/i18n/date-locales'
import { cn } from '@/lib/utils'
import { addMinutes, format, getDay, parse, startOfWeek } from 'date-fns'
import { useLocale, useTranslations } from 'next-intl'
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type SyntheticEvent,
} from 'react'
import {
  dateFnsLocalizer,
  Views,
  type DateLocalizer,
  type SlotInfo,
} from 'react-big-calendar'
import withDragAndDrop, {
  type EventInteractionArgs,
} from 'react-big-calendar/lib/addons/dragAndDrop'
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css'
import { useCalendarLabelOptions } from '../hooks/use-calendar-label-options'
import { useWorkdaySpan } from '../hooks/use-working-hours'
import { anchorFromElement, type PanelAnchor } from './anchored-panel'
import { MonthEventContent, TimeGridEventContent } from './grid-event'
import {
  CalendarColumnHeader,
  MonthDateHeader,
  MonthWeekdayHeader,
  WeekDayHeader,
} from './grid-headers'
import { CalendarLabelsProvider } from './labels/calendar-labels-context'
import OffscreenEventsHint from './offscreen-events-hint'
import SlotCreate from './slot-create'

type CalendarEventWithDate = CalendarEvent & {
  start: Date
  end: Date
  allDay: boolean
  displayState?: EventDisplayState
}

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales: DATE_LOCALES,
})

/** Time grids open on the working day rather than on midnight. */
const SCROLL_TO_TIME = new Date(1970, 0, 1, 8, 0, 0)

const DnDCalendar = withDragAndDrop<CalendarEventWithDate, CalendarColumn>(
  ShadcnBigCalendar
)

const gridComponents = {
  event: TimeGridEventContent,
  week: { header: WeekDayHeader },
  month: {
    event: MonthEventContent,
    header: MonthWeekdayHeader,
    dateHeader: MonthDateHeader,
  },
}

const dayByCalendarComponents = {
  ...gridComponents,
  resourceHeader: CalendarColumnHeader,
}

/** Id of the block drawn at the place of the event being created. */
const DRAFT_EVENT_ID = 'sogo-draft-event'

const resourceIdAccessor = (column: CalendarColumn) => column.id
const resourceTitleAccessor = (column: CalendarColumn) => column.title

export interface CalendarViewProps {
  view: CalendarViewMode
  date: Date
  events: CalendarEventWithDate[]
  selectedSlot: SlotInfo | null
  calendarColorMap: Record<string, string | undefined>
  defaultColor: string
  defaultCalendarId?: string
  calendars: Calendar[]
  /** Columns of the day-by-calendar view: the displayed calendars, in sidebar order. */
  calendarColumns?: CalendarColumn[]
  /** Timezone the grid is shown in. */
  timeZone: string
  /** Event whose card is open, highlighted in the grid. */
  selectedEventId?: string | null

  onViewChange: (view: CalendarViewMode) => void
  onNavigate: (date: Date) => void
  onSelectSlot: (slot: SlotInfo) => void
  onSelectedSlotClose: () => void
  onSelectEvent?: (event: CalendarEvent, anchor?: PanelAnchor) => void
  onDeleteEvent?: (event: CalendarEventWithDate) => Promise<void>
  onEventDrop: (args: EventInteractionArgs<CalendarEventWithDate>) => void
  onEventResize: (args: EventInteractionArgs<CalendarEventWithDate>) => void
}

function CalendarView({
  view,
  date,
  events,
  selectedSlot,
  calendarColorMap,
  defaultColor,
  defaultCalendarId,
  calendars,
  calendarColumns = [],
  timeZone,
  selectedEventId = null,
  onViewChange,
  onNavigate,
  onSelectSlot,
  onSelectedSlotClose,
  onSelectEvent,
  onEventDrop,
  onEventResize,
}: CalendarViewProps) {
  const locale = useLocale()
  const t = useTranslations('CALENDARS')
  const isMobile = useIsMobile()
  const isDayByCalendar = view === DAY_BY_CALENDAR_VIEW
  const gridRef = useRef<HTMLDivElement>(null)
  const { labels: preferenceLabels } = useCalendarLabelOptions()
  const workday = useWorkdaySpan()
  const isRealSlotSelection = useSlotSelectionGuard()
  useCloseMoreEventsOnEscape()
  useMoreEventsFocus()

  const calendarNames = useMemo(() => {
    const names: Record<string, string> = {}
    for (const calendar of calendars) {
      if (calendar.id) names[calendar.id] = calendar.name
      if (calendar.key) names[calendar.key] = calendar.name
    }
    return names
  }, [calendars])

  const showDay = useCallback(
    (day: Date) => {
      onNavigate(day)
      onViewChange(Views.DAY)
      // The button that opened the day goes away with its view.
      focusIfLost(() => document.getElementById(CALENDAR_PERIOD_ID))
    },
    [onNavigate, onViewChange]
  )

  // The library names its month table in English, without any option.
  useEffect(() => {
    gridRef.current
      ?.querySelector('.rbc-month-view')
      ?.setAttribute('aria-label', t('grid.month_view.string'))
  }, [view, isMobile, t])

  const isEventModifiable = useCallback(
    (event: CalendarEventWithDate) =>
      getEventPermissions(
        event,
        findCalendarByRef(calendars, event.calendar_id ?? event.calendar_key)
      ).canModify,
    [calendars]
  )

  // Touch drag on the time grid fights with scrolling: on mobile the grid is
  // only used by the day-by-calendar view, read-only except for creation.
  const isEventDraggable = useCallback(
    (event: CalendarEventWithDate) =>
      !isMobile && event.id !== DRAFT_EVENT_ID && isEventModifiable(event),
    [isEventModifiable, isMobile]
  )

  const eventColumnAccessor = useCallback(
    (event: CalendarEventWithDate) => getEventColumnId(event, calendars),
    [calendars]
  )

  // Hours outside the user's working day are shaded. Read-only columns look
  // disabled, so a click that creates nothing is expected.
  const slotPropGetter = useCallback(
    (slot: Date, resourceId?: number | string) => {
      const minutes = slot.getHours() * 60 + slot.getMinutes()
      const isReadOnly = calendarColumns.some(
        (column) => column.id === String(resourceId) && column.readOnly
      )
      return {
        className: cn(
          (minutes < workday.from || minutes >= workday.to) && 'sogo-off-hours',
          isDayByCalendar && isReadOnly && 'sogo-read-only-slot'
        ),
      }
    },
    [calendarColumns, isDayByCalendar, workday]
  )

  // A slot picked in a column creates the event in that column's calendar.
  const createCalendarKey =
    selectedSlot?.resourceId !== undefined && selectedSlot.resourceId !== null
      ? String(selectedSlot.resourceId)
      : (defaultCalendarId ?? '')

  // The slot being filled in stays drawn in the grid behind the card.
  const gridEvents = useMemo(() => {
    if (!selectedSlot) return events
    const allDay = isWholeDaySelection(selectedSlot.start, selectedSlot.end)
    const draft: CalendarEventWithDate = {
      id: DRAFT_EVENT_ID,
      calendar_id: createCalendarKey,
      title: t('grid.newEvent.string'),
      start: selectedSlot.start,
      end: selectedSlot.end,
      date_start: selectedSlot.start.toISOString(),
      date_end: selectedSlot.end.toISOString(),
      allDay,
      all_day: allDay,
      created_at: '',
      updated_at: '',
    }
    return [...events, draft]
  }, [createCalendarKey, events, selectedSlot, t])

  const eventStyleGetter = useCallback(
    (event: CalendarEventWithDate) => ({
      className: cn(
        'sogo-event',
        event.id === DRAFT_EVENT_ID
          ? 'sogo-event-draft'
          : `sogo-event-${event.displayState ?? getEventDisplayState(event)}`
      ),
      style: {
        '--sogo-event-color':
          calendarColorMap[event.calendar_id ?? ''] || defaultColor,
      } as CSSProperties,
    }),
    [calendarColorMap, defaultColor]
  )

  const handleSelectSlot = useCallback(
    (slot: SlotInfo) => {
      if (!isRealSlotSelection()) return
      // A plain click gives one grid step: use the calendar's own duration.
      const isPlainClick =
        slot.action !== 'select' && !isWholeDaySelection(slot.start, slot.end)
      const calendar = findCalendarByRef(
        calendars,
        slot.resourceId != null ? String(slot.resourceId) : defaultCalendarId
      )
      onSelectSlot(
        isPlainClick
          ? { ...slot, end: addMinutes(slot.start, newEventMinutes(calendar)) }
          : slot
      )
    },
    [calendars, defaultCalendarId, isRealSlotSelection, onSelectSlot]
  )

  const handleSelectEvent = useCallback(
    (event: CalendarEventWithDate, domEvent: SyntheticEvent<HTMLElement>) => {
      if (event.id === DRAFT_EVENT_ID) return
      onSelectEvent?.(event, anchorFromElement(domEvent.currentTarget))
    },
    [onSelectEvent]
  )

  // Events are focusable, but the library leaves the keys to us.
  const handleEventKey = useCallback(
    (event: CalendarEventWithDate, domEvent: SyntheticEvent) => {
      const { key } = domEvent as KeyboardEvent<HTMLElement>
      if (key !== 'Enter' && key !== ' ') return
      // Space would scroll the grid.
      domEvent.preventDefault()
      handleSelectEvent(event, domEvent as KeyboardEvent<HTMLElement>)
    },
    [handleSelectEvent]
  )

  // Lists (schedule, mobile) open the card in the middle of the screen.
  const handleListEventClick = useCallback(
    (event: CalendarEvent) => onSelectEvent?.(event),
    [onSelectEvent]
  )

  const selectedGridEvent =
    events.find((event) => event.id === selectedEventId) ?? null

  const messages = useMemo(
    () => ({
      allDay: t('eventForm.allDay.label.string'),
      showMore: (
        count: number,
        _hidden: CalendarEventWithDate[],
        cellEvents: CalendarEventWithDate[]
      ) => {
        const day = getSharedDay(cellEvents)
        const spokenDay =
          day &&
          `, ${new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(day)}`
        // Typed as a string by the library, which only renders it.
        return (
          <>
            {t('grid.more.string', { count })}
            {spokenDay && <span className="sr-only">{spokenDay}</span>}
          </>
        ) as unknown as string
      },
    }),
    [locale, t]
  )

  const creation = (
    <SlotCreate
      selectedSlot={selectedSlot}
      calendarKey={createCalendarKey}
      calendars={calendars}
      timeZone={timeZone}
      onSlotChange={onSelectSlot}
      onClose={onSelectedSlotClose}
    />
  )

  // Mobile view rendering (the day-by-calendar view keeps the time grid)
  if (isMobile && !isDayByCalendar) {
    return (
      <CalendarNamesContext.Provider value={calendarNames}>
        <CalendarLabelsProvider labels={preferenceLabels}>
          <div className="flex h-full flex-col">
            {creation}

            {view === Views.AGENDA ? (
              <div className="flex-1 overflow-hidden">
                <AgendaView
                  events={events}
                  date={date}
                  calendarColorMap={calendarColorMap}
                  onEventClick={handleListEventClick}
                />
              </div>
            ) : (
              <MobileCalendarView
                view={toBigCalendarView(view)}
                date={date}
                events={events}
                calendarColorMap={calendarColorMap}
                defaultColor={defaultColor}
                onNavigate={onNavigate}
                onViewChange={onViewChange}
                onEventClick={handleListEventClick}
              />
            )}
          </div>
        </CalendarLabelsProvider>
      </CalendarNamesContext.Provider>
    )
  }

  // Desktop view rendering
  return (
    <CalendarNamesContext.Provider value={calendarNames}>
      <CalendarLabelsProvider labels={preferenceLabels}>
        <div className="flex h-full flex-col">
          {creation}

          {view === Views.AGENDA ? (
            <div className="flex-1 overflow-hidden">
              <AgendaView
                events={events}
                date={date}
                calendarColorMap={calendarColorMap}
                onEventClick={handleListEventClick}
              />
            </div>
          ) : isDayByCalendar && calendarColumns.length === 0 ? (
            <div className="text-muted-foreground flex flex-1 items-center justify-center p-6 text-center text-sm">
              {t('dayByCalendar.noCalendars.string')}
            </div>
          ) : (
            <div className="flex h-full flex-1 flex-col overflow-hidden">
              <div
                ref={gridRef}
                className={cn(
                  'sogo-calendar-wrapper relative h-full min-h-0 w-full flex-1',
                  isDayByCalendar && 'sogo-calendar-by-calendar',
                  isSingleDayView(view) && 'sogo-calendar-single-day'
                )}
                style={{ '--sogo-slot-color': defaultColor } as CSSProperties}
              >
                <DnDCalendar
                  localizer={localizer}
                  style={{ height: '100%' }}
                  components={
                    isDayByCalendar ? dayByCalendarComponents : gridComponents
                  }
                  messages={messages}
                  popup
                  dayLayoutAlgorithm="no-overlap"
                  selected={selectedGridEvent}
                  selectable
                  date={date}
                  onNavigate={onNavigate}
                  view={toBigCalendarView(view)}
                  onView={onViewChange}
                  onDrillDown={showDay}
                  resources={isDayByCalendar ? calendarColumns : undefined}
                  resourceIdAccessor={resourceIdAccessor}
                  resourceTitleAccessor={resourceTitleAccessor}
                  resourceAccessor={eventColumnAccessor}
                  slotPropGetter={slotPropGetter}
                  resizable={!isMobile}
                  draggableAccessor={isEventDraggable}
                  resizableAccessor={isEventDraggable}
                  events={gridEvents}
                  onSelectSlot={handleSelectSlot}
                  onSelectEvent={handleSelectEvent}
                  onKeyPressEvent={handleEventKey}
                  onEventDrop={onEventDrop}
                  onEventResize={onEventResize}
                  eventPropGetter={eventStyleGetter}
                  toolbar={false}
                  culture={locale}
                  scrollToTime={SCROLL_TO_TIME}
                  formats={{
                    // Month cells: 1, 2… rather than the default 01, 02…
                    dateFormat: 'd',
                    // 'p' is the locale's short time: 2:30 PM in en, 14:30 in fr.
                    timeGutterFormat: (
                      date: Date,
                      culture: string | undefined,
                      localizer: DateLocalizer | undefined
                    ) =>
                      localizer
                        ? localizer.format(
                            date,
                            usesTwelveHourClock(locale) ? 'h a' : 'HH:mm',
                            culture
                          )
                        : '',
                    eventTimeRangeFormat: (
                      { start, end }: { start: Date; end: Date },
                      culture: string | undefined,
                      localizer: DateLocalizer | undefined
                    ) =>
                      localizer
                        ? `${localizer.format(start, 'p', culture)} – ${localizer.format(end, 'p', culture)}`
                        : '',
                    agendaTimeRangeFormat: (
                      { start, end }: { start: Date; end: Date },
                      culture: string | undefined,
                      localizer: DateLocalizer | undefined
                    ) =>
                      localizer
                        ? `${localizer.format(start, 'p', culture)} – ${localizer.format(end, 'p', culture)}`
                        : '',
                  }}
                />
                {view !== Views.MONTH && (
                  <OffscreenEventsHint
                    gridRef={gridRef}
                    contentKey={`${view}-${date.toDateString()}-${gridEvents
                      .map((event) => `${event.id}${event.start.getTime()}`)
                      .join()}`}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </CalendarLabelsProvider>
    </CalendarNamesContext.Provider>
  )
}

export default memo(CalendarView)
