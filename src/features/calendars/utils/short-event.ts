/** Longest timed event, in minutes, whose box in the time grid only fits one line. */
export const SHORT_EVENT_MAX_MINUTES = 30

/** CSS class of a short event: the time grid shows its title without the time range. */
export const SHORT_EVENT_CLASS_NAME = 'sogo-event-short'

/**
 * True for a timed event of SHORT_EVENT_MAX_MINUTES or less: its box is one
 * line high, so the time range above the title would hide the title.
 */
export function isShortTimedEvent(event: {
  start: Date
  end: Date
  all_day?: boolean
}): boolean {
  if (event.all_day) return false
  const minutes = (event.end.getTime() - event.start.getTime()) / 60_000
  return minutes <= SHORT_EVENT_MAX_MINUTES
}
