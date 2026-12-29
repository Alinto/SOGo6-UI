import { toWorkdaySpan, toWorkingHours } from '../use-working-hours'

jest.mock('@/features/user-profile', () => ({ useProfile: jest.fn() }))

describe('working hours from the preferences', () => {
  it('keeps the minutes of the working day', () => {
    expect(toWorkdaySpan('09:30', '17:45')).toEqual({ from: 570, to: 1065 })
    expect(toWorkingHours('09:30', '17:45')).toEqual({ start: 9, end: 17 })
  })

  it('falls back to 8:00 to 18:00 when missing or reversed', () => {
    const fallback = { from: 480, to: 1080 }
    expect(toWorkdaySpan(undefined, undefined)).toEqual(fallback)
    expect(toWorkdaySpan('18:00', '09:00')).toEqual(fallback)
  })
})
