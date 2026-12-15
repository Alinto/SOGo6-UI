import {
  eventOverlapsDay,
  exclusiveToInclusiveDay,
  inclusiveToExclusiveDay,
  isWholeDaySelection,
} from '../all-day-range'

describe('all-day range helpers', () => {
  it('turns an exclusive end into the last day and back', () => {
    expect(exclusiveToInclusiveDay('2024-07-15', '2024-07-16')).toBe(
      '2024-07-15'
    )
    expect(exclusiveToInclusiveDay('2024-07-31', '2024-08-02')).toBe(
      '2024-08-01'
    )
    expect(inclusiveToExclusiveDay('2024-12-31')).toBe('2025-01-01')
  })

  it('keeps an end that is not after the start', () => {
    expect(exclusiveToInclusiveDay('2024-07-15', '2024-07-15')).toBe(
      '2024-07-15'
    )
  })

  it('recognises whole-day selections only', () => {
    expect(
      isWholeDaySelection(new Date(2024, 6, 15), new Date(2024, 6, 16))
    ).toBe(true)
    expect(
      isWholeDaySelection(new Date(2024, 6, 15, 10), new Date(2024, 6, 15, 11))
    ).toBe(false)
    expect(
      isWholeDaySelection(new Date(2024, 6, 15), new Date(2024, 6, 15))
    ).toBe(false)
  })

  it('places multi-day and overnight events on each of their days', () => {
    const trip = { start: new Date(2024, 6, 15), end: new Date(2024, 6, 18) }
    expect(eventOverlapsDay(trip, new Date(2024, 6, 14))).toBe(false)
    expect(eventOverlapsDay(trip, new Date(2024, 6, 17, 12))).toBe(true)
    // Exclusive end: not on the 18th.
    expect(eventOverlapsDay(trip, new Date(2024, 6, 18))).toBe(false)

    const night = {
      start: new Date(2024, 6, 15, 22),
      end: new Date(2024, 6, 16, 2),
    }
    expect(eventOverlapsDay(night, new Date(2024, 6, 16))).toBe(true)

    const instant = {
      start: new Date(2024, 6, 15, 9),
      end: new Date(2024, 6, 15, 9),
    }
    expect(eventOverlapsDay(instant, new Date(2024, 6, 15))).toBe(true)
  })
})
