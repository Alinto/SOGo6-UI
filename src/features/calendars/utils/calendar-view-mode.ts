import { Views, type View } from 'react-big-calendar'

/**
 * Day view with one column per displayed calendar. react-big-calendar renders
 * it as its day view grouped by resources (one resource per calendar).
 */
export const DAY_BY_CALENDAR_VIEW = 'day_by_calendar'

/** Views offered by the calendar page: react-big-calendar views plus ours. */
export type CalendarViewMode = View | typeof DAY_BY_CALENDAR_VIEW

/** The react-big-calendar view that renders a view of the page. */
export function toBigCalendarView(view: CalendarViewMode): View {
  return view === DAY_BY_CALENDAR_VIEW ? Views.DAY : view
}

/** Views showing a single day: same date range and navigation step. */
export function isSingleDayView(view: CalendarViewMode): boolean {
  return view === Views.DAY || view === DAY_BY_CALENDAR_VIEW
}
