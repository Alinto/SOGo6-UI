import type { Calendar } from '@/features/calendars/calendars-types'

/**
 * Calendar a new task goes to: among the writable calendars, the checked
 * (displayed) ones, the default one first, else the first. Null when no
 * writable calendar is checked: the task would be created out of sight.
 */
export function pickTaskCalendar(
  writableCalendars: Calendar[],
  isCalendarVisible: (calendarRef: string) => boolean
): Calendar | null {
  const visible = writableCalendars.filter((calendar) =>
    isCalendarVisible(calendar.key ?? calendar.id ?? '')
  )
  return visible.find((calendar) => calendar.is_default) ?? visible[0] ?? null
}
