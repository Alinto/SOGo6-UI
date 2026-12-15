import { differenceInCalendarDays, startOfDay } from 'date-fns'

/**
 * All-day ranges are stored with an exclusive end (RFC 5545, also what
 * react-big-calendar uses), but people read and type an inclusive end:
 * a one-day event on the 17th is 17 → 18 in storage, 17 → 17 in the form.
 */

/** `yyyy-mm-dd` of the inclusive last day, from an exclusive end date. */
export function exclusiveToInclusiveDay(startDay: string, endDay: string) {
  if (!endDay || endDay <= startDay) return endDay
  return shiftDay(endDay, -1)
}

/** `yyyy-mm-dd` of the exclusive end, from the inclusive last day. */
export function inclusiveToExclusiveDay(endDay: string) {
  return shiftDay(endDay, 1)
}

function shiftDay(day: string, amount: number): string {
  const [year, month, date] = day.slice(0, 10).split('-').map(Number)
  const shifted = new Date(Date.UTC(year, month - 1, date + amount))
  return shifted.toISOString().slice(0, 10)
}

/**
 * True for a grid selection made of whole days (month view cell, all-day
 * row): both bounds are local midnights, at least one day apart.
 */
export function isWholeDaySelection(start: Date, end: Date): boolean {
  return (
    start.getTime() === startOfDay(start).getTime() &&
    end.getTime() === startOfDay(end).getTime() &&
    differenceInCalendarDays(end, start) >= 1
  )
}

/**
 * True when an event (grid Dates, exclusive end) is on `day`, also on the
 * later days of a multi-day or overnight event, not only on its first day.
 */
export function eventOverlapsDay(
  event: { start: Date | string; end: Date | string },
  day: Date
): boolean {
  const start = new Date(event.start)
  const end = new Date(event.end)
  const dayStart = startOfDay(day)
  const nextDay = new Date(dayStart)
  nextDay.setDate(nextDay.getDate() + 1)
  if (start >= nextDay) return false
  // A zero-length event belongs to the day it starts.
  return end > dayStart || start >= dayStart
}
