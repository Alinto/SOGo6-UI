import {
  formatEventDateLabel,
  formatEventTimeLabel,
} from '../format-event-range'

describe('event range labels', () => {
  it('uses the given locale, not the browser one', () => {
    const start = new Date('2026-12-19T09:00:00.000Z')
    const end = new Date('2026-12-19T09:30:00.000Z')

    expect(formatEventDateLabel(start, end, false, 'en-US', 'UTC')).toBe(
      'Saturday, December 19, 2026'
    )
    expect(formatEventDateLabel(start, end, false, 'fr-FR', 'UTC')).toBe(
      'samedi 19 décembre 2026'
    )
  })

  it('follows the locale clock and the display timezone', () => {
    const start = new Date('2026-12-19T09:00:00.000Z')
    const end = new Date('2026-12-19T09:30:00.000Z')

    expect(formatEventTimeLabel(start, end, false, 'en-US', 'UTC')).toMatch(
      /^9:00\sAM\s–\s9:30\sAM$/
    )
    expect(
      formatEventTimeLabel(start, end, false, 'fr-FR', 'Europe/Paris')
    ).toMatch(/^10:00\s–\s10:30$/)
  })

  it('gives all-day events their span and no time', () => {
    // Exclusive end: 13 and 14 December.
    const start = new Date('2026-12-13T00:00:00.000Z')
    const end = new Date('2026-12-15T00:00:00.000Z')

    expect(formatEventTimeLabel(start, end, true, 'en-US', 'UTC')).toBeNull()
    expect(formatEventDateLabel(start, end, true, 'en-US', 'UTC')).toMatch(
      /December 13.*14, 2026/
    )
    expect(
      formatEventDateLabel(
        start,
        new Date('2026-12-14T00:00:00.000Z'),
        true,
        'en-US',
        'UTC'
      )
    ).toBe('Sunday, December 13, 2026')
  })
})
