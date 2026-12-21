'use client'

import {
  DEFAULT_CALENDAR_COLOR,
  type CalendarEvent,
} from '@/features/calendars'
import {
  formatEventDateLabel,
  formatEventTimeLabel,
} from '@/features/calendars/utils/format-event-range'
import { cn } from '@/lib/utils'
import { startOfDay } from 'date-fns'
import { useLocale, useTranslations } from 'next-intl'
import EventLabelBars from './labels/event-label-bars'

type CalendarEventWithDate = CalendarEvent & {
  start: Date
  end: Date
}

interface AgendaViewProps {
  events: CalendarEventWithDate[]
  date: Date
  calendarColorMap: Record<string, string | undefined>
  onEventClick?: (event: CalendarEvent) => void
}

export function AgendaView({
  events,
  date,
  calendarColorMap,
  onEventClick,
}: AgendaViewProps) {
  const t = useTranslations('CALENDARS')
  const locale = useLocale()
  const dayNumberFormat = new Intl.DateTimeFormat(locale, { day: 'numeric' })
  const monthFormat = new Intl.DateTimeFormat(locale, { month: 'short' })
  const fromDay = startOfDay(date)

  // Events not over before the selected day: today's all-day and ongoing
  // events stay listed.
  const upcomingEvents = events
    .filter((event) => new Date(event.end) > fromDay)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
    .slice(0, 100) // Limit to 100 events for performance

  if (upcomingEvents.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-muted-foreground text-center">
          <p className="text-lg font-medium">{t('schedule.noEvents.string')}</p>
          <p className="text-sm">{t('schedule.noUpcomingEvents.string')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="flex-1 space-y-4 md:p-6">
        {upcomingEvents.map((event) => {
          const eventDate = new Date(event.start)
          const eventEndDate = new Date(event.end)
          const allDay = event.all_day ?? false
          // Grid events are wall-clock Dates: format them without a timezone.
          const dateLabel = formatEventDateLabel(
            eventDate,
            eventEndDate,
            allDay,
            locale
          )
          const timeRangeLabel =
            formatEventTimeLabel(eventDate, eventEndDate, allDay, locale) ??
            t('eventForm.allDay.label.string')
          const color =
            calendarColorMap[event.calendar_id ?? ''] || DEFAULT_CALENDAR_COLOR

          const rowKey = `${event.calendar_id ?? ''}-${event.id ?? event.key ?? event.start.toISOString()}`

          return (
            <div
              key={rowKey}
              role={onEventClick ? 'button' : undefined}
              tabIndex={onEventClick ? 0 : undefined}
              className={cn(
                'border-border bg-card flex gap-4 rounded-lg border p-4 transition-colors',
                onEventClick &&
                  'hover:bg-muted/50 focus-visible:ring-ring cursor-pointer focus-visible:ring-2 focus-visible:outline-none'
              )}
              onClick={() => onEventClick?.(event)}
              onKeyDown={(e) => {
                if (!onEventClick || (e.key !== 'Enter' && e.key !== ' ')) {
                  return
                }
                e.preventDefault()
                onEventClick(event)
              }}
            >
              {/* Date Indicator */}
              <div className="flex min-w-fit flex-col items-center justify-start">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-lg font-semibold text-white"
                  style={{ backgroundColor: color }}
                >
                  {dayNumberFormat.format(eventDate)}
                </div>
                <p className="text-muted-foreground mt-1 text-xs">
                  {monthFormat.format(eventDate)}
                </p>
              </div>

              {/* Event Details */}
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold">
                  {event.title}
                </h3>
                <p className="text-muted-foreground mt-1 text-xs">
                  {dateLabel}
                </p>
                <p className="text-muted-foreground text-xs">
                  {timeRangeLabel}
                </p>
                {event.description && (
                  <p className="text-muted-foreground mt-2 line-clamp-2 text-xs">
                    {event.description}
                  </p>
                )}
              </div>
              <EventLabelBars categories={event.categories} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
