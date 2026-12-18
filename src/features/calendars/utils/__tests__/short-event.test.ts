import { isShortTimedEvent } from '../short-event'

const at = (hours: number, minutes = 0) =>
  new Date(2026, 11, 17, hours, minutes)

describe('isShortTimedEvent', () => {
  it('is true for a 30 minute event', () => {
    expect(isShortTimedEvent({ start: at(9), end: at(9, 30) })).toBe(true)
  })

  it('is true for a shorter or zero-length event', () => {
    expect(isShortTimedEvent({ start: at(9), end: at(9, 15) })).toBe(true)
    expect(isShortTimedEvent({ start: at(9), end: at(9) })).toBe(true)
  })

  it('is false for an event longer than 30 minutes', () => {
    expect(isShortTimedEvent({ start: at(9), end: at(9, 31) })).toBe(false)
    expect(isShortTimedEvent({ start: at(9), end: at(10) })).toBe(false)
  })

  it('is false for an all-day event', () => {
    expect(isShortTimedEvent({ start: at(0), end: at(0), all_day: true })).toBe(
      false
    )
  })
})
