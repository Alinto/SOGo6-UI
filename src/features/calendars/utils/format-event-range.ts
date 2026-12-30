/**
 * Locale-aware labels for an event's dates, so the event dialog, the
 * schedule view and the grid agree on language, 12/24-hour clock and timezone.
 *
 * `timeZone` is the timezone the Dates are read in. Leave it out for Dates
 * already converted to wall-clock time (grid events); pass the display
 * timezone for instants (API ISO strings), and 'UTC' for all-day API bounds.
 */

const LONG_DATE: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
}

const TIME: Intl.DateTimeFormatOptions = {
  hour: 'numeric',
  minute: '2-digit',
}

const formats = new Map<string, Intl.DateTimeFormat>()

/** Creating a format is slow, and the views need one or two per event. */
export function getDateFormat(
  locale: string,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat {
  const key = `${locale} ${JSON.stringify(options)}`
  let format = formats.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options)
    formats.set(key, format)
  }
  return format
}

// Half a day back from an exclusive midnight lands on the last day even on a
// DST change (23- or 25-hour day), whatever timezone the Date is read in.
const HALF_DAY_MS = 12 * 60 * 60 * 1000

function sameDay(a: Date, b: Date, timeZone?: string): boolean {
  const key = getDateFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  })
  return key.format(a) === key.format(b)
}

/** Last day of an all-day event whose end is exclusive. */
function lastAllDay(start: Date, exclusiveEnd: Date): Date {
  return exclusiveEnd.getTime() > start.getTime()
    ? new Date(exclusiveEnd.getTime() - HALF_DAY_MS)
    : start
}

/** Date part: one day, or the span of a multi-day event. */
export function formatEventDateLabel(
  start: Date,
  end: Date,
  allDay: boolean,
  locale: string,
  timeZone?: string
): string {
  const last = allDay ? lastAllDay(start, end) : end
  const format = getDateFormat(locale, { ...LONG_DATE, timeZone })
  return sameDay(start, last, timeZone)
    ? format.format(start)
    : format.formatRange(start, last)
}

/** Time part of a timed event; null for all-day events. */
export function formatEventTimeLabel(
  start: Date,
  end: Date,
  allDay: boolean,
  locale: string,
  timeZone?: string
): string | null {
  if (allDay) return null
  // The date label already gives both days of an event spanning midnight.
  const format = new Intl.DateTimeFormat(locale, { ...TIME, timeZone })
  return `${format.format(start)} – ${format.format(end)}`
}
