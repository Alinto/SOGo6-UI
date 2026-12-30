import { QUERY_TOKEN_KEYS, queryTokenAcceptsValue } from '../mail-search-form'
import {
  joinSearchQuery,
  splitSearchQuery,
  takeTypedChips,
  takeTypedKey,
} from '../search-query-chips'

describe('splitSearchQuery', () => {
  it('makes a chip of each recognized key, the rest is free text', () => {
    expect(
      splitSearchQuery('from:alice invoice subject:"budget 2027" foo:bar 2026')
    ).toEqual({
      chips: [
        { key: 'from', value: 'alice' },
        { key: 'subject', value: 'budget 2027' },
      ],
      text: 'invoice foo:bar 2026',
    })
  })

  it('reads the keys without case and keeps a quoted free phrase', () => {
    expect(splitSearchQuery('IS:unread "two words"')).toEqual({
      chips: [{ key: 'is', value: 'unread' }],
      text: '"two words"',
    })
  })

  it('keeps a key without value as text', () => {
    expect(splitSearchQuery('to:')).toEqual({ chips: [], text: 'to:' })
  })
})

describe('joinSearchQuery', () => {
  it('writes the chips first, quoted when needed, then the text', () => {
    expect(
      joinSearchQuery({
        chips: [
          { key: 'label', value: 'À faire' },
          { key: 'is', value: 'read' },
        ],
        text: 'invoice',
      })
    ).toBe('label:"À faire" is:read invoice')
  })

  it('leaves out a chip without value', () => {
    expect(
      joinSearchQuery({ chips: [{ key: 'from', value: ' ' }], text: '' })
    ).toBe('')
  })

  it('drops the quotes the query text cannot hold', () => {
    const join = (value: string) =>
      joinSearchQuery({ chips: [{ key: 'subject', value }], text: 'x' })
    expect(join('"budget 2027"')).toBe('subject:"budget 2027" x')
    expect(join('"budget')).toBe('subject:budget x')
    expect(join('5" screen')).toBe('subject:"5 screen" x')
    expect(join('5"')).toBe('subject:5" x')
    expect(join('"')).toBe('x')
  })

  it('round-trips with splitSearchQuery', () => {
    const text = 'match:any from:alice subject:"a b" label:Work invoice'
    expect(joinSearchQuery(splitSearchQuery(text))).toBe(text)
  })
})

describe('takeTypedChips', () => {
  it('waits for the space after a criterion', () => {
    expect(takeTypedChips('invoice to:jan')).toEqual({
      chips: [],
      text: 'invoice to:jan',
    })
  })

  it('turns a criterion followed by a space into a chip', () => {
    expect(takeTypedChips('invoice to:jane ')).toEqual({
      chips: [{ key: 'to', value: 'jane' }],
      text: 'invoice ',
    })
    expect(takeTypedChips('to:jane ')).toEqual({
      chips: [{ key: 'to', value: 'jane' }],
      text: '',
    })
  })

  it('leaves free words with their space', () => {
    expect(takeTypedChips('invoice ')).toEqual({ chips: [], text: 'invoice ' })
  })
})

describe('queryTokenAcceptsValue', () => {
  const fitting = (value: string) =>
    QUERY_TOKEN_KEYS.filter((key) => queryTokenAcceptsValue(key, value))

  it('offers only the text keys for a word', () => {
    expect(fitting('test')).toEqual([
      'from',
      'to',
      'bcc',
      'subject',
      'type',
      'in',
      'label',
    ])
  })

  it('adds the date keys for a date, and only a real one', () => {
    expect(fitting('2026-03-12')).toEqual(
      expect.arrayContaining(['after', 'before'])
    )
    expect(fitting('2026-03-12T10:00:00Z')).toEqual(
      expect.arrayContaining(['after', 'before'])
    )
    expect(fitting('2026-13-45')).not.toContain('after')
    expect(fitting('12/03/2026')).not.toContain('before')
  })

  it('adds the keys whose values are fixed', () => {
    expect(fitting('unread')).toContain('is')
    expect(fitting('attachment')).toContain('has')
    expect(fitting('>2mb')).toContain('size')
    expect(fitting('true')).toContain('subfolders')
    expect(fitting('any')).toContain('match')
    expect(fitting('unread')).not.toContain('size')
  })

  it('offers every key for an empty value', () => {
    expect(fitting('  ')).toEqual([...QUERY_TOKEN_KEYS])
  })
})

describe('takeTypedKey', () => {
  const names = Object.fromEntries(
    QUERY_TOKEN_KEYS.map((key) => [key, key])
  ) as Record<(typeof QUERY_TOKEN_KEYS)[number], string>
  names.label = 'Label'
  names.has = 'Type de pièce jointe'

  it('takes a key typed as in the query or as shown, any case', () => {
    expect(takeTypedKey('label:', names)).toEqual({ key: 'label', text: '' })
    expect(takeTypedKey('invoice LABEL:', names)).toEqual({
      key: 'label',
      text: 'invoice ',
    })
    expect(takeTypedKey('type de pièce jointe:', names)).toEqual({
      key: 'has',
      text: '',
    })
  })

  it('leaves other text', () => {
    expect(takeTypedKey('label', names)).toBeNull()
    expect(takeTypedKey('fromage:', names)).toBeNull()
    expect(takeTypedKey('unknown:', names)).toBeNull()
    expect(takeTypedKey('to:jane', names)).toBeNull()
  })
})
