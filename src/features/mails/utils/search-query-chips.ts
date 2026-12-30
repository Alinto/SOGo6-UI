import {
  QUERY_TOKEN_KEYS,
  QUERY_TOKEN_RE,
  quoteIfNeeded,
  type QueryTokenKey,
} from './mail-search-form'

/** A recognized `key:value` token of the search bar, shown as a chip. */
export interface SearchQueryChip {
  key: QueryTokenKey
  /** Value as the user reads it, without the quotes of the query text. */
  value: string
}

/** The search bar text split into chips and the free text typed after them. */
export interface SearchQueryParts {
  chips: SearchQueryChip[]
  /** Free text (words, unknown keys), kept as typed. */
  text: string
}

const KNOWN_KEYS = new Set<string>(QUERY_TOKEN_KEYS)

/**
 * Splits the search bar text: every recognized `key:value` token becomes a
 * chip, in order; the rest (free words, unknown keys) is the free text. A
 * free word and a chip combine the same way whatever their order, so moving
 * the chips first does not change the search.
 */
export function splitSearchQuery(text: string): SearchQueryParts {
  const chips: SearchQueryChip[] = []
  const free: string[] = []
  for (const match of text.matchAll(QUERY_TOKEN_RE)) {
    const [raw, quotedKey, quotedValue, key, value] = match
    const tokenKey = (quotedKey ?? key)?.toLowerCase()
    const tokenValue = quotedValue ?? value
    if (tokenKey && KNOWN_KEYS.has(tokenKey) && tokenValue) {
      chips.push({ key: tokenKey as QueryTokenKey, value: tokenValue })
    } else {
      free.push(raw)
    }
  }
  return { chips, text: free.join(' ') }
}

/**
 * Value of a chip as the query searches it. The query text has no way to
 * write a `"` inside a quoted value: the quotes typed around a value
 * (`"a b"`, or `"a b` not closed yet) or within several words are dropped.
 */
export function chipQueryValue(value: string): string {
  const trimmed = value.trim()
  return trimmed.startsWith('"') || quoteIfNeeded(trimmed) !== trimmed
    ? trimmed.replace(/"/g, '').trim()
    : trimmed
}

/**
 * The search bar text of chips and free text: what the query parser reads.
 * A chip without value (being edited) is left out, so it searches nothing.
 */
export function joinSearchQuery({ chips, text }: SearchQueryParts): string {
  const tokens = chips
    .map((chip) => ({ ...chip, value: chipQueryValue(chip.value) }))
    .filter((chip) => chip.value !== '')
    .map((chip) => `${chip.key}:${quoteIfNeeded(chip.value)}`)
  // The space being typed after the text is the bar's own, not the query's.
  return [...tokens, text.trim()].filter(Boolean).join(' ')
}

/**
 * Free text being typed: once a recognized `key:value` token is followed by
 * a space, it is taken out of the text as a chip. Text still being typed
 * (no space after it) stays text.
 */
export function takeTypedChips(text: string): SearchQueryParts {
  if (!/\s$/.test(text)) return { chips: [], text }
  const { chips, text: rest } = splitSearchQuery(text)
  if (chips.length === 0) return { chips: [], text }
  return { chips, text: rest ? `${rest} ` : '' }
}

/**
 * Free text being typed that ends with a known key and its colon, written
 * as in the query (`label:`) or as the bar shows it (`Label:`, any case):
 * the key, for a chip to type the value in, and the text before it. Null
 * when the text does not end so.
 */
export function takeTypedKey(
  text: string,
  keyNames: Record<QueryTokenKey, string>
): { key: QueryTokenKey; text: string } | null {
  if (!text.endsWith(':')) return null
  const typed = text.slice(0, -1).toLowerCase()
  for (const key of QUERY_TOKEN_KEYS) {
    for (const name of [key, keyNames[key]]) {
      const folded = name.trim().toLowerCase()
      if (!folded || !typed.endsWith(folded)) continue
      const before = text.slice(0, typed.length - folded.length)
      // The whole word only: `fromage:` is no `from:`.
      if (before === '' || /\s$/.test(before)) return { key, text: before }
    }
  }
  return null
}
