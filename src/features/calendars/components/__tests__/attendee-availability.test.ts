import {
  findNextFreeSlot,
  getAttendeeAvailability,
  getFreeBusyWindow,
  getPeopleFreeBusy,
  getVisibleRange,
  parseCompactUtc,
  toDaySpan,
  type PersonFreeBusy,
} from '../utils'

const ana = { name: 'Ana', email: 'ana@example.com' }
const bob = { name: 'Bob', email: 'bob@example.com' }
// Tuesday.
const at = (time: string, day = '2026-12-22') => new Date(`${day}T${time}:00Z`)
const map = {
  'ANA@example.com': {
    periods: [
      { start: '20261222T090000Z', end: '20261222T100000Z', type: 'busy' },
      { start: '20261222T140000Z', end: '20261222T150000Z', type: 'tentative' },
      { start: '20261222T160000Z', end: '20261222T170000Z', type: 'free' },
    ],
  },
}

describe('parseCompactUtc', () => {
  it('parses compact UTC strings into the correct instant', () => {
    expect(parseCompactUtc('20260511T090000Z').toISOString()).toBe(
      '2026-05-11T09:00:00.000Z'
    )
  })
})

describe('getPeopleFreeBusy', () => {
  it('keeps no answer apart from an empty calendar', () => {
    const people = getPeopleFreeBusy({ 'bob@example.com': { periods: [] } }, [
      ana,
      bob,
    ])
    expect(people.map((person) => person.periods)).toEqual([null, []])
  })

  it('leaves out the edited event for the people it invites only', () => {
    const periods = map['ANA@example.com'].periods.slice(0, 1)
    const people = getPeopleFreeBusy(
      { 'ana@example.com': { periods }, 'bob@example.com': { periods } },
      [ana, bob],
      { start: at('09:00'), end: at('10:00'), emails: ['Ana@example.com'] }
    )
    expect(people[0].periods).toEqual([])
    expect(people[1].periods).toHaveLength(1)
  })
})

describe('getAttendeeAvailability', () => {
  const people = getPeopleFreeBusy(map, [ana, bob])

  it('lists who is busy and whose calendar is unknown', () => {
    expect(getAttendeeAvailability(people, at('09:30'), at('10:30'))).toEqual({
      busy: [ana],
      tentative: [],
      unknown: [bob],
    })
  })

  it('tells an unconfirmed period from a busy one', () => {
    const result = getAttendeeAvailability(people, at('14:30'), at('15:30'))
    expect(result.busy).toEqual([])
    expect(result.tentative).toEqual([ana])
  })

  it('does not count a meeting that ends when the event starts', () => {
    expect(
      getAttendeeAvailability(people, at('10:00'), at('11:00')).busy
    ).toEqual([])
  })
})

describe('toDaySpan', () => {
  it('places a period in the timezone of the event', () => {
    expect(
      toDaySpan(at('09:00'), at('10:00'), '2026-12-22', 'Asia/Tokyo')
    ).toEqual({ from: 18 * 60, to: 19 * 60 })
  })

  it('splits a period crossing midnight', () => {
    const night = [at('22:00'), at('02:00', '2026-12-23')] as const
    expect(toDaySpan(...night, '2026-12-22', 'UTC')).toEqual({
      from: 22 * 60,
      to: 24 * 60,
    })
    expect(toDaySpan(...night, '2026-12-23', 'UTC')).toEqual({
      from: 0,
      to: 2 * 60,
    })
    expect(toDaySpan(...night, '2026-12-24', 'UTC')).toBeNull()
  })
})

describe('getVisibleRange', () => {
  const hours = { start: 9, end: 17 }

  it('shows the working day with an hour on each side', () => {
    expect(getVisibleRange(hours, null)).toEqual({ from: 8 * 60, to: 19 * 60 })
  })

  it('widens to hold an event outside working hours', () => {
    expect(getVisibleRange(hours, { from: 6 * 60 + 30, to: 7 * 60 })).toEqual({
      from: 6 * 60,
      to: 19 * 60,
    })
  })
})

describe('getFreeBusyWindow', () => {
  it('is the same for every day of a week', () => {
    const monday = getFreeBusyWindow('2026-12-21', 'Europe/Paris')
    expect(monday).toEqual({
      start: '2026-12-20T23:00:00.000Z',
      end: '2027-01-03T23:00:00.000Z',
    })
    expect(getFreeBusyWindow('2026-12-27', 'Europe/Paris')).toEqual(monday)
  })
})

describe('findNextFreeSlot', () => {
  const find = (
    people: PersonFreeBusy[],
    after: Date,
    durationMinutes = 60,
    now = at('00:00')
  ) =>
    findNextFreeSlot({
      people,
      durationMinutes,
      after,
      until: at('00:00', '2027-01-04'),
      timeZone: 'UTC',
      workingHours: { start: 9, end: 17 },
      now,
    })
  const busy = (start: Date, end: Date) => ({ start, end, tentative: false })

  it('waits until everyone is free, unconfirmed periods included', () => {
    const people: PersonFreeBusy[] = [
      { member: ana, periods: [busy(at('09:00'), at('11:15'))] },
      {
        member: bob,
        periods: [{ ...busy(at('12:00'), at('13:30')), tentative: true }],
      },
    ]
    expect(find(people, at('10:00'))).toEqual(at('13:30'))
    expect(find(people, at('10:00'), 45)).toEqual(at('11:15'))
  })

  it('goes to the next working day, over the weekend', () => {
    const people = [
      {
        member: ana,
        periods: [busy(at('09:00', '2026-12-25'), at('17:30', '2026-12-25'))],
      },
    ]
    expect(find(people, at('10:00', '2026-12-25'))).toEqual(
      at('09:00', '2026-12-28')
    )
  })

  it('proposes nothing in the past', () => {
    expect(
      find([{ member: ana, periods: [] }], at('10:00'), 60, at('14:05'))
    ).toEqual(at('14:15'))
  })

  it('proposes nothing when no calendar is known or the event is too long', () => {
    expect(find([{ member: ana, periods: null }], at('10:00'))).toBeNull()
    expect(find([{ member: ana, periods: [] }], at('10:00'), 600)).toBeNull()
  })
})
