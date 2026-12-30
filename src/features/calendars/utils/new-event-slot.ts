import type { Calendar } from '@/features/calendars/calendars-types'
import { isSameDay } from 'date-fns'

export const FALLBACK_EVENT_MINUTES = 60

/** Hour proposed for a new event on a day other than today. */
const DEFAULT_START_HOUR = 9

/** Length of a new event: the calendar's setting, else one hour. */
export function newEventMinutes(
  calendar: Pick<Calendar, 'default_event_duration_min'> | undefined
): number {
  const minutes = calendar?.default_event_duration_min
  return minutes && minutes > 0 ? minutes : FALLBACK_EVENT_MINUTES
}

/** Next :00 or :30 after `date`, so a new event does not start mid-slot. */
export function nextHalfHour(date: Date): Date {
  const next = new Date(date)
  next.setSeconds(0, 0)
  next.setMinutes(next.getMinutes() < 30 ? 30 : 60)
  return next
}

/**
 * Bounds proposed by the "Create event" button: the next half hour when the
 * calendar shows today, the morning of the shown day otherwise.
 */
export function newEventBounds(
  shownDay: Date | null,
  now: Date,
  minutes: number
): { start: Date; end: Date } {
  const start =
    shownDay && !isSameDay(shownDay, now)
      ? new Date(
          shownDay.getFullYear(),
          shownDay.getMonth(),
          shownDay.getDate(),
          DEFAULT_START_HOUR
        )
      : nextHalfHour(now)
  return { start, end: new Date(start.getTime() + minutes * 60_000) }
}
