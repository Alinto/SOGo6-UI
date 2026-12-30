import { isSameDay } from 'date-fns'

/**
 * The only day all these events are on, e.g. those of a month cell; null when
 * they share several days.
 */
export function getSharedDay(
  events: { start: Date; end: Date }[]
): Date | null {
  if (events.length === 0) return null
  const from = Math.max(...events.map(({ start }) => start.getTime()))
  // A midnight end belongs to the day before.
  const to = Math.min(
    ...events.map(({ start, end }) =>
      Math.max(start.getTime(), end.getTime() - 1)
    )
  )
  return isSameDay(from, to) ? new Date(from) : null
}
