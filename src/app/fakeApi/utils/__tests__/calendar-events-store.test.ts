import type { CalendarEvent } from '@/features/calendars/calendars-types'
import { filterEventsByCategories } from '../calendar-events-store'

function event(key: string, categories?: string[]): CalendarEvent {
  return { key, categories } as CalendarEvent
}

const EVENTS = [
  event('meeting', ['CAL_MEETING']),
  event('perso', ['Été']),
  event('none'),
]

describe('filterEventsByCategories', () => {
  it('keeps every event without label filter', () => {
    expect(filterEventsByCategories(EVENTS, [])).toBe(EVENTS)
  })

  it('keeps the events having one of the labels (OR)', () => {
    const keys = filterEventsByCategories(EVENTS, ['CAL_MEETING', 'ete']).map(
      (e) => e.key
    )
    expect(keys).toEqual(['meeting', 'perso'])
  })

  it('compares without case or accents', () => {
    expect(
      filterEventsByCategories(EVENTS, ['cal_meeting']).map((e) => e.key)
    ).toEqual(['meeting'])
  })
})
