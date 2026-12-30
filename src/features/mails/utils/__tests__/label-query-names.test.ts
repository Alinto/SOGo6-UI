import {
  buildLabelQueryNames,
  RAW_LABEL_QUERY_NAMES,
} from '../label-query-names'
import {
  defaultSearchFormValues,
  mailSearchParamsToQueryText,
  queryTextToSearchFormValues,
} from '../mail-search-form'

const translations: Record<string, string> = {
  $label1: 'Important',
  $label2: 'Travail',
}
const displayName = (tag: { name: string; label?: string | null }) =>
  translations[tag.name] ?? tag.label ?? tag.name

describe('buildLabelQueryNames', () => {
  it('writes a built-in label by its translation and reads it back, without case', () => {
    const names = buildLabelQueryNames(
      [
        { name: '$label2', is_default: true },
        { name: 'Perso', is_default: false },
      ],
      displayName
    )
    expect(names.toText('$label2')).toBe('Travail')
    expect(names.fromText('Travail')).toBe('$label2')
    expect(names.fromText('travail')).toBe('$label2')
    // A label shown as its keyword, and a keyword typed by hand, are kept.
    expect(names.toText('Perso')).toBe('Perso')
    expect(names.fromText('Perso')).toBe('Perso')
    expect(names.fromText('$label2')).toBe('$label2')
    // A label the user does not have stays as is.
    expect(names.toText('$label9')).toBe('$label9')
  })

  it('uses the display label of a category', () => {
    const names = buildLabelQueryNames(
      [{ name: 'proj_x', is_default: false, label: 'Projet X' }],
      displayName
    )
    expect(names.toText('proj_x')).toBe('Projet X')
    expect(names.fromText('projet x')).toBe('proj_x')
  })

  it('keeps the keyword when the shown name is another label keyword', () => {
    // A user label named "Important" would make `label:Important` ambiguous.
    const names = buildLabelQueryNames(
      [
        { name: '$label1', is_default: true },
        { name: 'important', is_default: false },
      ],
      displayName
    )
    expect(names.toText('$label1')).toBe('$label1')
    expect(names.fromText('Important')).toBe('Important')
  })

  it('keeps the keywords when two labels share a shown name', () => {
    const names = buildLabelQueryNames(
      [
        { name: 'a', is_default: false, label: 'Same' },
        { name: 'b', is_default: false, label: 'same' },
      ],
      displayName
    )
    expect(names.toText('a')).toBe('a')
    expect(names.toText('b')).toBe('b')
    expect(names.fromText('Same')).toBe('Same')
  })

  it('has nothing to translate without labels', () => {
    expect(buildLabelQueryNames([], displayName)).toBe(RAW_LABEL_QUERY_NAMES)
  })
})

describe('search bar text with label names', () => {
  const names = buildLabelQueryNames(
    [{ name: '$label2', is_default: true }],
    () => 'À faire'
  )

  it('round-trips a translated label with a space', () => {
    const text = mailSearchParamsToQueryText(
      { labels: ['$label2', 'Perso'] },
      names
    )
    expect(text).toBe('label:"À faire" label:Perso')
    const values = queryTextToSearchFormValues(
      text,
      defaultSearchFormValues,
      names
    )
    expect(values.labels).toEqual(['$label2', 'Perso'])
  })

  it('writes the keywords without names', () => {
    expect(mailSearchParamsToQueryText({ labels: ['$label2'] })).toBe(
      'label:$label2'
    )
  })
})

describe('LabelQueryNames.colorOf', () => {
  const names = buildLabelQueryNames(
    [
      { name: '$label2', is_default: true, color: '#00ff00' },
      { name: 'Perso', is_default: false, color: '' },
    ],
    displayName
  )

  it('gives the color of a label named as shown or by its keyword, without case', () => {
    expect(names.colorOf('Travail')).toBe('#00ff00')
    expect(names.colorOf('travail')).toBe('#00ff00')
    expect(names.colorOf('$label2')).toBe('#00ff00')
  })

  it('falls back to the theme color for a label without one', () => {
    expect(names.colorOf('perso')).toBe('hsl(var(--primary))')
  })

  it('has no color for an unknown label', () => {
    expect(names.colorOf('Inconnu')).toBeUndefined()
    expect(RAW_LABEL_QUERY_NAMES.colorOf('$label2')).toBeUndefined()
  })
})

describe('LabelQueryNames.texts', () => {
  it('lists the labels as the bar writes them', () => {
    const names = buildLabelQueryNames(
      [
        { name: '$label2', is_default: true },
        { name: 'proj_x', is_default: false, label: 'Projet X' },
        { name: 'Perso', is_default: false },
      ],
      displayName
    )
    expect(names.texts).toEqual(['Travail', 'Projet X', 'Perso'])
    expect(RAW_LABEL_QUERY_NAMES.texts).toEqual([])
  })
})
