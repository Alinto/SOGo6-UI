import { tagColor, type MailboxTag } from './searchable-mail-tags'

/**
 * How the search bar writes the labels: by the name the user sees (the
 * translation of a built-in label such as `$label2`, or a category's display
 * label) instead of the IMAP keyword, and how it reads them back.
 */
export interface LabelQueryNames {
  /** Text of the `label:` token for a stored keyword. */
  toText: (name: string) => string
  /** Stored keyword of a `label:` token value (as typed or shown). */
  fromText: (text: string) => string
  /**
   * Color of the label a `label:` token value names (as shown or as its
   * keyword, without case), undefined for a label the user does not have.
   */
  colorOf: (text: string) => string | undefined
  /** The user's labels as the bar writes them (`toText` of each one). */
  texts: string[]
}

/** Labels written as their IMAP keyword, read back unchanged. */
export const RAW_LABEL_QUERY_NAMES: LabelQueryNames = {
  toText: (name) => name,
  fromText: (text) => text,
  colorOf: () => undefined,
  texts: [],
}

type NamedTag = Pick<MailboxTag, 'name' | 'is_default' | 'color'> & {
  label?: string | null
}

/**
 * Names of the bar for the user's labels. A label is shown by its display
 * name only when that name reads back to it alone (compared without case): a
 * display name shared by two labels, or equal to the keyword of another one,
 * would be ambiguous, so that label stays written as its keyword. A keyword
 * typed by hand (`label:$label2`) is always read as is.
 */
export function buildLabelQueryNames(
  tags: NamedTag[],
  displayName: (tag: NamedTag) => string
): LabelQueryNames {
  const keywords = new Set(tags.map((tag) => tag.name.toLowerCase()))
  const colorByName = new Map<string, string>()
  for (const tag of tags) {
    const name = tag.name.toLowerCase()
    if (!colorByName.has(name)) colorByName.set(name, tagColor(tag))
  }
  const candidates = new Map<string, { name: string; shown: string }[]>()
  for (const tag of tags) {
    const shown = displayName(tag).trim()
    const folded = shown.toLowerCase()
    if (!shown || folded === tag.name.toLowerCase()) continue
    candidates.set(folded, [
      ...(candidates.get(folded) ?? []),
      { name: tag.name, shown },
    ])
  }

  const shownByName = new Map<string, string>()
  const nameByShown = new Map<string, string>()
  for (const [folded, entries] of candidates) {
    if (entries.length !== 1 || keywords.has(folded)) continue
    const [{ name, shown }] = entries
    shownByName.set(name.toLowerCase(), shown)
    nameByShown.set(folded, name)
  }

  const fromText = (text: string) =>
    nameByShown.get(text.trim().toLowerCase()) ?? text
  if (shownByName.size === 0 && colorByName.size === 0) {
    return RAW_LABEL_QUERY_NAMES
  }
  return {
    toText: (name) => shownByName.get(name.toLowerCase()) ?? name,
    fromText,
    colorOf: (text) => colorByName.get(fromText(text).trim().toLowerCase()),
    texts: tags.map(
      (tag) => shownByName.get(tag.name.toLowerCase()) ?? tag.name
    ),
  }
}
