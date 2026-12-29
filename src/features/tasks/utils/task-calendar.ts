import type { Calendar } from '@/features/calendars/calendars-types'

/**
 * Calendar a new task goes to: among the writable calendars, the checked
 * (displayed) ones, the user's own before the shared ones, the default one
 * first. Null when no writable calendar is checked: the task would be created
 * out of sight.
 */
export function pickTaskCalendar(
  writableCalendars: Calendar[],
  isCalendarVisible: (calendarRef: string) => boolean,
  isShared: (calendar: Calendar) => boolean
): Calendar | null {
  const visible = writableCalendars.filter((calendar) =>
    isCalendarVisible(calendar.key ?? calendar.id ?? '')
  )
  // Never a colleague's calendar while one of the user's own is checked.
  const own = visible.filter((calendar) => !isShared(calendar))
  const candidates = own.length > 0 ? own : visible
  return (
    candidates.find((calendar) => calendar.is_default) ?? candidates[0] ?? null
  )
}
