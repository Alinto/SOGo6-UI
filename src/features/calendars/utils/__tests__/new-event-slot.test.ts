import {
  newEventBounds,
  newEventMinutes,
} from '@/features/calendars/utils/new-event-slot'

const now = new Date(2026, 11, 22, 14, 10)

describe('newEventBounds', () => {
  it('starts at the next half hour when today is shown', () => {
    expect(newEventBounds(null, now, 60)).toEqual({
      start: new Date(2026, 11, 22, 14, 30),
      end: new Date(2026, 11, 22, 15, 30),
    })
  })

  it('starts in the morning of the day shown otherwise', () => {
    expect(newEventBounds(new Date(2026, 11, 28, 18), now, 30)).toEqual({
      start: new Date(2026, 11, 28, 9),
      end: new Date(2026, 11, 28, 9, 30),
    })
  })
})

describe('newEventMinutes', () => {
  it("uses the calendar's duration, else one hour", () => {
    expect(newEventMinutes({ default_event_duration_min: 45 })).toBe(45)
    expect(newEventMinutes({ default_event_duration_min: null })).toBe(60)
    expect(newEventMinutes(undefined)).toBe(60)
  })
})
