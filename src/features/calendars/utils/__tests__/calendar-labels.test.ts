import {
  calendarLabelColor,
  normalizeCalendarLabels,
  resolveEventLabels,
  UNKNOWN_LABEL_COLOR,
} from '../calendar-labels'

const MEETING = { name: 'CAL_MEETING', color: '#7367f0', is_default: true }
const PERSO = { name: 'Perso', color: '#22c55e', is_default: false }

describe('calendarLabelColor', () => {
  it('keeps the color of the label', () => {
    expect(calendarLabelColor(MEETING)).toBe('#7367f0')
  })

  it.each([null, undefined, '', '  '])(
    'uses the unknown grey for a missing color (%p)',
    (color) => {
      expect(calendarLabelColor({ color })).toBe(UNKNOWN_LABEL_COLOR)
    }
  )
})

describe('normalizeCalendarLabels', () => {
  it('keeps the labels in their order', () => {
    expect(normalizeCalendarLabels([MEETING, PERSO])).toEqual([MEETING, PERSO])
  })

  it('trims names and drops empty names and case duplicates', () => {
    expect(
      normalizeCalendarLabels([
        { name: ' Perso ', color: '#22c55e', is_default: false },
        { name: ' ', color: '#000', is_default: false },
        { name: 'perso', color: '#111', is_default: false },
      ])
    ).toEqual([PERSO])
  })

  it('gives a missing color as null', () => {
    expect(
      normalizeCalendarLabels([{ name: 'Perso', is_default: false }])
    ).toEqual([{ name: 'Perso', color: null, is_default: false }])
  })
})

describe('resolveEventLabels', () => {
  it('returns nothing for an event without labels', () => {
    expect(resolveEventLabels(undefined, [MEETING])).toEqual([])
    expect(resolveEventLabels([], [MEETING])).toEqual([])
  })

  it('matches the labels by name, then without case, keeping the order', () => {
    expect(
      resolveEventLabels(['perso', 'CAL_MEETING'], [MEETING, PERSO])
    ).toEqual([
      { name: 'perso', color: '#22c55e', is_default: false, known: true },
      { name: 'CAL_MEETING', color: '#7367f0', is_default: true, known: true },
    ])
  })

  it('keeps a value no label matches as unknown, in grey', () => {
    expect(resolveEventLabels(['Affaire'], [MEETING])).toEqual([
      {
        name: 'Affaire',
        color: UNKNOWN_LABEL_COLOR,
        is_default: false,
        known: false,
      },
    ])
  })
})
