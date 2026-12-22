'use client'

import {
  DEFAULT_CALENDAR_COLOR,
  type CalendarEvent,
} from '@/features/calendars'
import { useSpokenEvent } from '@/features/calendars/hooks/use-spoken-event'
import {
  formatEventDateLabel,
  formatEventTimeLabel,
} from '@/features/calendars/utils/format-event-range'
import { announce } from '@/lib/a11y/announcer'
import { cn } from '@/lib/utils'
import { isSameDay, startOfDay } from 'date-fns'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect } from 'react'

/** For performance. */
const MAX_EVENTS = 100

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
  const describe = useSpokenEvent()
  const dayNumberFormat = new Intl.DateTimeFormat(locale, { day: 'numeric' })
  const monthFormat = new Intl.DateTimeFormat(locale, { month: 'short' })
  const fromDay = startOfDay(date)

  // Events not over before the selected day: today's all-day and ongoing
  // events stay listed.
  const allUpcomingEvents = events
    .filter((event) => new Date(event.end) > fromDay)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
  const upcomingEvents = allUpcomingEvents.slice(0, MAX_EVENTS)

  const limitNotice =
    allUpcomingEvents.length > MAX_EVENTS
      ? t('schedule.limited.string', {
          count: MAX_EVENTS,
          total: allUpcomingEvents.length,
        })
      : ''
  useEffect(() => {
    announce(limitNotice)
  }, [limitNotice])

  // One list per starting day.
  const days: { date: Date; events: CalendarEventWithDate[] }[] = []
  for (const event of upcomingEvents) {
    const start = new Date(event.start)
    const day = days.at(-1)
    if (day && isSameDay(day.date, start)) day.events.push(event)
    else days.push({ date: start, events: [event] })
  }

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

  const renderEvent = (event: CalendarEventWithDate) => {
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
    const { details } = describe(event)

    // Only spans: a button cannot hold headings or paragraphs.
    const content = (
      <>
        {/* Date Indicator, said again by the date below */}
        <span
          aria-hidden
          className="flex min-w-fit flex-col items-center justify-start"
        >
          <span
            className="flex h-12 w-12 items-center justify-center rounded-lg font-semibold text-white"
            style={{ backgroundColor: color }}
          >
            {dayNumberFormat.format(eventDate)}
          </span>
          <span className="text-muted-foreground mt-1 block text-xs">
            {monthFormat.format(eventDate)}
          </span>
        </span>

        {/* Event Details */}
        <span className="block min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">
            {event.title}
          </span>{' '}
          <span className="text-muted-foreground mt-1 block text-xs">
            {dateLabel}
          </span>{' '}
          <span className="text-muted-foreground block text-xs">
            {timeRangeLabel}
          </span>{' '}
          {details && <span className="sr-only">{details}</span>}{' '}
          {event.description && (
            <span className="text-muted-foreground mt-2 line-clamp-2 text-xs">
              {event.description}
            </span>
          )}
        </span>
      </>
    )
    const className =
      'border-border bg-card flex w-full gap-4 rounded-lg border p-4 text-left transition-colors'

    return (
      <li
        key={`${event.calendar_id ?? ''}-${event.id ?? event.key ?? event.start.toISOString()}`}
      >
        {onEventClick ? (
          <button
            type="button"
            className={cn(
              className,
              'hover:bg-muted/50 focus-visible:ring-ring cursor-pointer focus-visible:ring-2 focus-visible:outline-none'
            )}
            onClick={() => onEventClick(event)}
          >
            {content}
          </button>
        ) : (
          <div className={className}>{content}</div>
        )}
      </li>
    )
  }

  return (
    // relative: keeps the hidden texts inside the scrolled area.
    <div className="relative flex h-full flex-col overflow-y-auto">
      {limitNotice && <p className="sr-only">{limitNotice}</p>}
      <div className="flex-1 space-y-4 md:p-6">
        {days.map((day) => (
          <section key={day.date.toISOString()}>
            <h3
              className="sr-only"
              aria-current={
                isSameDay(day.date, new Date()) ? 'date' : undefined
              }
            >
              {formatEventDateLabel(day.date, day.date, false, locale)}
            </h3>
            <ul className="space-y-4">{day.events.map(renderEvent)}</ul>
          </section>
        ))}
      </div>
    </div>
  )
}
