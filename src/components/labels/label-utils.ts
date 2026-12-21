/**
 * A label of the user preferences (calendar or contact categories): built-in
 * labels have `is_default` and a name that is an untranslated key
 * (`CAL_MEETING`, `CONTACT_FRIEND`), user labels are stored by their name.
 */
export type PreferenceLabel = {
  name: string
  color?: string | null
  is_default: boolean
}

/** Color of a label no preference defines (unknown or color-less). */
export const UNKNOWN_LABEL_COLOR = 'hsl(var(--muted-foreground))'

/** A label as shown on an item: resolved against the user's labels. */
export type ResolvedLabel = {
  /** Value stored in the item (`CATEGORIES`). */
  name: string
  color: string
  is_default: boolean
  /** False when no preference label has this name. */
  known: boolean
}

/** The label's own color, or the unknown-label grey when it has none. */
export function labelColor(label: Pick<PreferenceLabel, 'color'>): string {
  return label.color?.trim() || UNKNOWN_LABEL_COLOR
}

/**
 * The user's labels as stored in the preferences, cleaned up: names trimmed,
 * empty names dropped, and a name already met (compared without case) dropped,
 * in their order.
 */
export function normalizeLabels(labels: PreferenceLabel[]): PreferenceLabel[] {
  const result: PreferenceLabel[] = []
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
 * Matches the labels of an item to the user's labels: same name first, then
 * the same name without case. A value no label matches is kept as unknown
 * (grey), so the user still sees it and can remove it.
 */
export function resolveLabels(
  categories: string[] | undefined,
  preferenceLabels: PreferenceLabel[]
): ResolvedLabel[] {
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
      color: labelColor(label),
      is_default: label.is_default,
      known: true,
    }
  })
}
