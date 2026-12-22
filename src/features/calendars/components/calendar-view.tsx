'use client'

import ShadcnBigCalendar from '@/components/calendar'
import { type Calendar, type CalendarEvent } from '@/features/calendars'
import { CALENDAR_PERIOD_ID } from '@/features/calendars/calendar-constants'
import { AgendaView } from '@/features/calendars/components/agenda-view'
import { MobileCalendarView } from '@/features/calendars/components/mobile-calendar-view'
import { CalendarNamesContext } from '@/features/calendars/hooks/use-spoken-event'
import {
  getEventColumnId,
  type CalendarColumn,
} from '@/features/calendars/utils/calendar-columns'
import {
  DAY_BY_CALENDAR_VIEW,
  toBigCalendarView,
  type CalendarViewMode,
} from '@/features/calendars/utils/calendar-view-mode'
import {
  findCalendarByRef,
  getEventPermissions,
} from '@/features/calendars/utils/event-permissions'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { focusIfLost } from '@/lib/a11y/focus'
import { DATE_LOCALES } from '@/lib/i18n/date-locales'
import { cn } from '@/lib/utils'
import { format, getDay, parse, startOfWeek } from 'date-fns'
import { Lock } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { memo, useCallback, useEffect, useMemo, useRef } from 'react'
import {
  dateFnsLocalizer,
  Views,
  type DateLocalizer,
  type ResourceHeaderProps,
  type SlotInfo,
} from 'react-big-calendar'
import withDragAndDrop, {
  type EventInteractionArgs,
} from 'react-big-calendar/lib/addons/dragAndDrop'
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css'
import EventCreateDialog from './event-create-dialog'
import GridEvent from './grid-event'
import {
  MonthDateHeader,
  MonthShowMore,
  ShowDayContext,
  WeekDayHeader,
} from './grid-headers'

type CalendarEventWithDate = CalendarEvent & {
  start: Date
  end: Date
  allDay: boolean
}

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales: DATE_LOCALES,
})

/** True when the locale writes times on a 12-hour clock (en: 2 PM). */
function usesTwelveHourClock(locale: string): boolean {
  const hourCycle = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
  }).resolvedOptions().hourCycle
  return hourCycle === 'h11' || hourCycle === 'h12'
}

/** Dark or white text, whichever reads better on a `#rrggbb` background. */
function readableTextColor(background: string): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(background.trim())?.[1]
  if (!hex) return '#fff'
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255
    return value <= 0.03928
      ? value / 12.92
      : Math.pow((value + 0.055) / 1.055, 2.4)
  }
  const luminance =
    0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4)
  // Above ~0.18 white text falls under a 4.5:1 contrast ratio.
  return luminance > 0.18 ? '#111827' : '#fff'
}

/** Time grids open on the working day rather than on midnight. */
const SCROLL_TO_TIME = new Date(1970, 0, 1, 8, 0, 0)

const DnDCalendar = withDragAndDrop<CalendarEventWithDate, CalendarColumn>(
  ShadcnBigCalendar
)

const calendarSlotSelectionGuardComponents = {
  event: GridEvent,
  showMore: MonthShowMore,
  week: { header: WeekDayHeader },
  month: { dateHeader: MonthDateHeader },
}

/** Column header of the day-by-calendar view: calendar color and name. */
function CalendarColumnHeader({
  label,
  resource,
}: ResourceHeaderProps<CalendarColumn>) {
  const t = useTranslations('CALENDARS')
  const readOnlyLabel = t('sidebar.readOnlyCalendar.string')

  return (
    <div
      className="sogo-calendar-column-header flex min-w-0 items-center justify-center gap-1.5 px-1"
      title={
        resource.readOnly
          ? `${resource.title} (${readOnlyLabel})`
          : resource.title
      }
    >
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: resource.color }}
      />
      <span className="truncate">{label}</span>
      {resource.readOnly && (
        <Lock
          className="text-muted-foreground size-3 shrink-0"
          aria-label={readOnlyLabel}
          data-testid="calendar-column-read-only"
        >
          <title>{readOnlyLabel}</title>
        </Lock>
      )}
    </div>
  )
}

const dayByCalendarComponents = {
  ...calendarSlotSelectionGuardComponents,
  resourceHeader: CalendarColumnHeader,
}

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

  onViewChange: (view: CalendarViewMode) => void
  onNavigate: (date: Date) => void
  onSelectSlot: (slot: SlotInfo) => void
  onSelectedSlotClose: () => void
  onSelectEvent?: (event: CalendarEvent) => void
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
    (event: CalendarEventWithDate) => !isMobile && isEventModifiable(event),
    [isEventModifiable, isMobile]
  )

  const eventColumnAccessor = useCallback(
    (event: CalendarEventWithDate) => getEventColumnId(event, calendars),
    [calendars]
  )

  // Read-only columns look disabled, so a click that creates nothing is expected.
  const slotPropGetter = useCallback(
    (_date: Date, resourceId?: number | string) => {
      const column = calendarColumns.find(
        (calendarColumn) => calendarColumn.id === String(resourceId)
      )
      return column?.readOnly ? { className: 'sogo-read-only-slot' } : {}
    },
    [calendarColumns]
  )

  // A slot picked in a column creates the event in that column's calendar.
  const createCalendarKey =
    selectedSlot?.resourceId !== undefined && selectedSlot.resourceId !== null
      ? String(selectedSlot.resourceId)
      : (defaultCalendarId ?? '')

  // Inject dynamic CSS for calendar colors
  useEffect(() => {
    const STYLE_ID = 'calendar-colors-style'

    // Remove existing style if present
    const existingStyle = document.getElementById(STYLE_ID)
    if (existingStyle) {
      existingStyle.remove()
    }

    const style = document.createElement('style')
    style.id = STYLE_ID

    let cssRules = `
      .rbc-slot-selection {
        background-color: ${defaultColor} !important;
      }
    `

    Object.entries(calendarColorMap).forEach(([calendarId, color]) => {
      cssRules += `
        .rbc-event[data-calendar-id="${CSS.escape(calendarId)}"] {
          background-color: ${color} !important;
          border-color: ${color} !important;
        }
      `
    })

    style.innerHTML = cssRules
    document.head.appendChild(style)

    return () => {
      const styleToRemove = document.getElementById(STYLE_ID)
      if (styleToRemove) {
        styleToRemove.remove()
      }
    }
  }, [defaultColor, calendarColorMap])

  const eventStyleGetter = (event: CalendarEventWithDate) => {
    const color = calendarColorMap[event.calendar_id ?? ''] || defaultColor

    return {
      style: {
        backgroundColor: color,
        borderRadius: '4px',
        opacity: event.status === 'cancelled' ? 0.5 : 0.9,
        color: readableTextColor(color),
        border: `1px solid ${color}`,
        display: 'block',
        textDecoration: event.status === 'cancelled' ? 'line-through' : 'none',
      },
    }
  }

  const calendarNames = useMemo(() => {
    const names: Record<string, string> = {}
    for (const calendar of calendars) {
      if (calendar.id) names[calendar.id] = calendar.name
      if (calendar.key) names[calendar.key] = calendar.name
    }
    return names
  }, [calendars])

  const gridMessages = useMemo(
    () => ({ allDay: t('grid.all_day.string') }),
    [t]
  )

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
  const gridRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    gridRef.current
      ?.querySelector('.rbc-month-view')
      ?.setAttribute('aria-label', t('grid.month_view.string'))
  }, [view, isMobile, t])

  // The library makes the events focusable but only opens them on click.
  const handleEventKeyDown = (
    event: CalendarEventWithDate,
    e: React.SyntheticEvent<HTMLElement>
  ) => {
    const { key } = e as React.KeyboardEvent<HTMLElement>
    if (key !== 'Enter' && key !== ' ') return
    e.preventDefault()
    onSelectEvent?.(event)
  }

  // Mobile view rendering (the day-by-calendar view keeps the time grid)
  if (isMobile && !isDayByCalendar) {
    return (
      <CalendarNamesContext.Provider value={calendarNames}>
        <div className="flex h-full flex-col">
          <EventCreateDialog
            selectedSlot={selectedSlot}
            calendarKey={createCalendarKey}
            calendars={calendars}
            onClose={onSelectedSlotClose}
          />

          {view === Views.AGENDA ? (
            <div className="flex-1 overflow-hidden">
              <AgendaView
                events={events}
                date={date}
                calendarColorMap={calendarColorMap}
                onEventClick={onSelectEvent}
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
              onEventClick={onSelectEvent}
            />
          )}
        </div>
      </CalendarNamesContext.Provider>
    )
  }

  // Desktop view rendering
  return (
    <CalendarNamesContext.Provider value={calendarNames}>
      <div className="flex h-full flex-col">
        <EventCreateDialog
          selectedSlot={selectedSlot}
          calendarKey={createCalendarKey}
          calendars={calendars}
          onClose={onSelectedSlotClose}
        />

        {view === Views.AGENDA ? (
          <div className="flex-1 overflow-hidden">
            <AgendaView
              events={events}
              date={date}
              calendarColorMap={calendarColorMap}
              onEventClick={onSelectEvent}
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
                'sogo-calendar-wrapper h-full min-h-0 w-full flex-1',
                isDayByCalendar && 'sogo-calendar-by-calendar'
              )}
            >
              <ShowDayContext.Provider value={showDay}>
                <DnDCalendar
                  localizer={localizer}
                  style={{ height: '100%' }}
                  components={
                    isDayByCalendar
                      ? dayByCalendarComponents
                      : calendarSlotSelectionGuardComponents
                  }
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
                  slotPropGetter={isDayByCalendar ? slotPropGetter : undefined}
                  resizable={!isMobile}
                  draggableAccessor={isEventDraggable}
                  resizableAccessor={isEventDraggable}
                  events={events}
                  onSelectSlot={onSelectSlot}
                  onSelectEvent={onSelectEvent}
                  onKeyPressEvent={handleEventKeyDown}
                  messages={gridMessages}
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
              </ShowDayContext.Provider>
            </div>
          </div>
        )}
      </div>
    </CalendarNamesContext.Provider>
  )
}

export default memo(CalendarView)
