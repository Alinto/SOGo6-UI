import {
  labelColor,
  normalizeLabels,
  resolveLabels,
  type ResolvedLabel,
} from '@/components/labels/label-utils'

export { UNKNOWN_LABEL_COLOR } from '@/components/labels/label-utils'

/** A label as shown on an event: resolved against the user's labels. */
export type ResolvedCalendarLabel = ResolvedLabel

/** The label's own color, or the unknown-label grey when it has none. */
export const calendarLabelColor = labelColor

/** The user's calendar labels as stored in the preferences, cleaned up. */
export const normalizeCalendarLabels = normalizeLabels

/** Matches the labels of an event to the user's labels (unknown ones in grey). */
export const resolveEventLabels = resolveLabels

/** Most label bars drawn on an event; the rest are counted (`+N`). */
export const MAX_EVENT_LABEL_BARS = 3
