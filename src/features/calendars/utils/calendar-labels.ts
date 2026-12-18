import type { CalendarTag } from '../calendars-types'

/** Color of a label no preference defines (unknown or color-less). */
export const UNKNOWN_LABEL_COLOR = 'hsl(var(--muted-foreground))'

/** A label as shown on an event: resolved against the user's labels. */
export type ResolvedCalendarLabel = {
  /** Value stored in the event (`CATEGORIES`). */
  name: string
  color: string
  is_default: boolean
  /** False when no preference label has this name. */
  known: boolean
}

/** The label's own color, or the unknown-label grey when it has none. */
export function calendarLabelColor(tag: Pick<CalendarTag, 'color'>): string {
  return tag.color?.trim() || UNKNOWN_LABEL_COLOR
}

/**
 * The user's labels as stored in the preferences, cleaned up: names trimmed,
 * empty names dropped, and a name already met (compared without case) dropped,
 * in their order.
 */
export function normalizeCalendarLabels(labels: CalendarTag[]): CalendarTag[] {
  const result: CalendarTag[] = []
  const seen = new Set<string>()
  for (const label of labels) {
    const name = label.name?.trim()
    if (!name) continue
    const folded = name.toLowerCase()
    if (seen.has(folded)) continue
    seen.add(folded)
    result.push({
      name,
      color: label.color ?? null,
      is_default: Boolean(label.is_default),
    })
  }
  return result
}

/**
 * Matches the labels of an event to the user's labels: same name first, then
 * the same name without case. A value no label matches is kept as unknown
 * (grey), so the user still sees it and can remove it.
 */
export function resolveEventLabels(
  categories: string[] | undefined,
  preferenceLabels: CalendarTag[]
): ResolvedCalendarLabel[] {
  if (!categories?.length) return []
  const byName = new Map(preferenceLabels.map((label) => [label.name, label]))
  const byFolded = new Map(
    preferenceLabels.map((label) => [label.name.toLowerCase(), label])
  )
  return categories.map((name) => {
    const label = byName.get(name) ?? byFolded.get(name.toLowerCase())
    if (!label) {
      return {
        name,
        color: UNKNOWN_LABEL_COLOR,
        is_default: false,
        known: false,
      }
    }
    return {
      name,
      color: calendarLabelColor(label),
      is_default: label.is_default,
      known: true,
    }
  })
}

/** Most label bars drawn on an event; the rest are counted (`+N`). */
export const MAX_EVENT_LABEL_BARS = 3
