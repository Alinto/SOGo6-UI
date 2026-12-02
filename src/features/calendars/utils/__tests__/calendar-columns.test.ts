import type { Calendar } from '@/features/calendars/calendars-types'
import {
  getCalendarColumns,
  getEventColumnId,
  groupCalendarsBySection,
  isDropInOtherCalendar,
} from '../calendar-columns'

const ME = 'me@example.com'
const isOtherOwner = (owner?: string | null) => Boolean(owner) && owner !== ME

const calendar = (overrides: Partial<Calendar>): Calendar => ({
  name: 'Calendar',
  description: null,
  ...overrides,
})

const personal = calendar({
  key: 'personal',
  name: 'Personal',
  color: '#3B82F6',
  owner: ME,
})
const birthdays = calendar({ key: 'birthdays', name: 'Birthdays', owner: ME })
const teamShared = calendar({
  key: 'team',
  name: 'Team Calendar',
  owner: 'team-lead@example.com',
  source_type: 'shared',
})
const companyShared = calendar({
  key: 'company',
  name: 'Company Meetings',
  owner: 'admin@example.com',
  source_type: 'shared',
})
const weather = calendar({
  key: 'weather',
  name: 'Weather',
  source_type: 'subscription',
})

// API order mixes the sections on purpose.
const calendars = [weather, teamShared, personal, companyShared, birthdays]

describe('groupCalendarsBySection', () => {
  it('splits personal, shared (by owner then name) and subscription calendars', () => {
    expect(groupCalendarsBySection(calendars, isOtherOwner)).toEqual({
      personals: [personal, birthdays],
      shared: [companyShared, teamShared],
      subscriptions: [weather],
    })
  })

  it('returns empty sections without calendars', () => {
    expect(groupCalendarsBySection(undefined, isOtherOwner)).toEqual({
      personals: [],
      shared: [],
      subscriptions: [],
    })
  })
})

describe('getCalendarColumns', () => {
  it('returns one column per displayed calendar in sidebar order', () => {
    const columns = getCalendarColumns(calendars, isOtherOwner, () => true)

    expect(columns.map((column) => column.id)).toEqual([
      'personal',
      'birthdays',
      'company',
      'team',
      'weather',
    ])
    expect(columns[0]).toEqual({
      id: 'personal',
      title: 'Personal',
      color: '#3B82F6',
      readOnly: false,
      calendar: personal,
    })
  })

  it('marks read-only shares and subscriptions as read-only columns', () => {
    const readOnlyShare = calendar({
      key: 'ro',
      name: 'Read only',
      owner: 'boss@example.com',
      source_type: 'shared',
      rights: {
        can_create_objects: false,
      } as Calendar['rights'],
    })
    const columns = getCalendarColumns(
      [personal, readOnlyShare, weather],
      isOtherOwner,
      () => true
    )

    expect(
      Object.fromEntries(columns.map((column) => [column.id, column.readOnly]))
    ).toEqual({ personal: false, ro: true, weather: true })
  })

  it('leaves out hidden calendars', () => {
    const columns = getCalendarColumns(
      calendars,
      isOtherOwner,
      (id) => id === 'birthdays' || id === 'team'
    )

    expect(columns.map((column) => column.id)).toEqual(['birthdays', 'team'])
  })

  it('falls back to the id when the calendar has no key', () => {
    const columns = getCalendarColumns(
      [calendar({ id: 'legacy-id', name: '' })],
      isOtherOwner,
      () => true
    )

    expect(columns).toEqual([
      expect.objectContaining({ id: 'legacy-id', title: 'legacy-id' }),
    ])
  })
})

describe('getEventColumnId', () => {
  const withIds = [calendar({ key: 'cal-key', id: 'cal-id', name: 'A' })]

  it('maps an event referencing the calendar id to the calendar key', () => {
    expect(getEventColumnId({ calendar_id: 'cal-id' }, withIds)).toBe('cal-key')
  })

  it('uses calendar_key when calendar_id is empty', () => {
    expect(
      getEventColumnId({ calendar_id: '', calendar_key: 'cal-key' }, withIds)
    ).toBe('cal-key')
  })

  it('keeps the raw reference of an unknown calendar', () => {
    expect(getEventColumnId({ calendar_id: 'gone' }, withIds)).toBe('gone')
  })
})

describe('isDropInOtherCalendar', () => {
  const event = { calendar_id: 'personal' }

  it('is false within the same column', () => {
    expect(isDropInOtherCalendar(event, 'personal', calendars)).toBe(false)
  })

  it('is true for another column', () => {
    expect(isDropInOtherCalendar(event, 'team', calendars)).toBe(true)
  })

  it('is false outside the day-by-calendar view (no column)', () => {
    expect(isDropInOtherCalendar(event, undefined, calendars)).toBe(false)
  })
})
