'use client'

import {
  DEFAULT_CALENDAR_COLOR,
  type CalendarEvent,
} from '@/features/calendars'
import {
  formatEventDateLabel,
  formatEventTimeLabel,
} from '@/features/calendars/utils/format-event-range'
import { announce } from '@/lib/a11y/announcer'
import { cn } from '@/lib/utils'
import { differenceInCalendarDays, format, isToday, startOfDay } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect } from 'react'
import EventRow, { type ListedEvent } from './event-row'

interface AgendaViewProps {
  events: ListedEvent[]
  date: Date
  calendarColorMap: Record<string, string | undefined>
  onEventClick?: (event: CalendarEvent) => void
}

/** Limit for performance. */
const MAX_EVENTS = 100

interface AgendaDay {
  key: string
  day: Date
  events: ListedEvent[]
}

/**
 * Events, all over after `from`, under the day they start. One already
 * running on `from` is listed that day.
 */
function groupByDay(events: ListedEvent[], from: Date): AgendaDay[] {
  const days = new Map<string, AgendaDay>()
  events
    .toSorted(
      (a, b) =>
        new Date(a.start).getTime() - new Date(b.start).getTime() ||
        Number(b.all_day ?? false) - Number(a.all_day ?? false)
    )
    .slice(0, MAX_EVENTS)
    .forEach((event) => {
      const start = new Date(event.start)
      const day = start < from ? from : startOfDay(start)
      const key = format(day, 'yyyy-MM-dd')
      const group = days.get(key)
      if (group) group.events.push(event)
      else days.set(key, { key, day, events: [event] })
    })
  return Array.from(days.values())
}

export function AgendaView({
  events,
  date,
  calendarColorMap,
  onEventClick,
}: AgendaViewProps) {
  const t = useTranslations('CALENDARS')
  const locale = useLocale()
  const from = startOfDay(date)
  const upcomingEvents = events.filter((event) => new Date(event.end) > from)
  const days = groupByDay(upcomingEvents, from)

  const limitNotice =
    upcomingEvents.length > MAX_EVENTS
      ? t('schedule.limited.string', {
          count: MAX_EVENTS,
          total: upcomingEvents.length,
        })
      : ''
  useEffect(() => {
    announce(limitNotice)
  }, [limitNotice])

  if (days.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-muted-foreground text-center">
          <CalendarDays
            aria-hidden="true"
            className="mx-auto mb-3 size-10 opacity-40"
          />
          <p className="text-lg font-medium">{t('schedule.noEvents.string')}</p>
          <p className="text-sm">{t('schedule.noUpcomingEvents.string')}</p>
        </div>
      </div>
    )
  }

  return (
    // relative: keeps the hidden texts inside the scrolled area.
    <div className="relative h-full overflow-y-auto">
      {limitNotice && <p className="sr-only">{limitNotice}</p>}
      <ol className="mx-auto max-w-4xl divide-y px-2 pb-24 md:px-6 md:pb-6">
        {days.map(({ key, day, events: dayEvents }) => {
          const today = isToday(day)
          return (
            <li key={key} className="flex gap-3 py-2 md:gap-6">
              <h2
                aria-current={today ? 'date' : undefined}
                className="sticky top-0 flex h-fit w-14 shrink-0 flex-col items-center pt-2 md:w-20"
              >
                <span className="sr-only">
                  {new Intl.DateTimeFormat(locale, {
                    dateStyle: 'full',
                  }).format(day)}
                </span>
                <span
                  aria-hidden="true"
                  className="text-muted-foreground text-xs font-medium"
                >
                  {new Intl.DateTimeFormat(locale, {
                    weekday: 'short',
                  }).format(day)}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-9 items-center justify-center rounded-full text-lg font-semibold tabular-nums',
                    today && 'bg-primary text-primary-foreground'
                  )}
                >
                  {day.getDate()}
                </span>
                <span
                  aria-hidden="true"
                  className="text-muted-foreground text-xs"
                >
                  {new Intl.DateTimeFormat(locale, { month: 'short' }).format(
                    day
                  )}
                </span>
              </h2>
              <ul className="min-w-0 flex-1">
                {dayEvents.map((event) => {
                  const start = new Date(event.start)
                  const end = new Date(event.end)
                  const allDay = event.all_day ?? false
                  // Half a day back: an exclusive midnight is the day before.
                  const lastDay = new Date(end.getTime() - 12 * 3_600_000)
                  const severalDays = allDay
                    ? differenceInCalendarDays(lastDay, start) > 0
                    : differenceInCalendarDays(end, start) > 0
                  return (
                    <li
                      key={`${event.calendar_id ?? ''}-${event.id ?? event.key ?? start.toISOString()}`}
                    >
                      <EventRow
                        event={event}
                        color={
                          calendarColorMap[event.calendar_id ?? ''] ||
                          DEFAULT_CALENDAR_COLOR
                        }
                        timeLabel={
                          // Grid events are wall-clock Dates: no timezone here.
                          formatEventTimeLabel(start, end, allDay, locale) ??
                          t('eventForm.allDay.label.string')
                        }
                        dateLabel={
                          severalDays
                            ? formatEventDateLabel(start, end, allDay, locale)
                            : undefined
                        }
                        onClick={onEventClick}
                      />
                    </li>
                  )
                })}
              </ul>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
