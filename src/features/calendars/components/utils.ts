import { fromWallClock, toWallClock } from '../utils/timezone-wall-clock'

export interface TeamMember {
  name: string
  email: string
}

export const DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5] // Monday to Friday
export interface WorkingHours {
  start: number
  /** Last hour included: 17 means until 18:00. */
  end: number
}

/** 8:00 to 18:00, when the user's preferences do not say otherwise. */
export const DEFAULT_WORKING_HOURS: WorkingHours = { start: 8, end: 17 }

export const DAY_MINUTES = 24 * 60

/** Times are proposed and picked by quarter of an hour. */
export const SLOT_MINUTES = 15

/** `yyyy-mm-dd` of the local fields of `date` (a wall-clock Date). */
export const localDayKey = (date: Date): string =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')

/** Wall-clock Date of a `yyyy-mm-dd` day, `minutes` after midnight. */
export const dayKeyToDate = (dayKey: string, minutes = 0): Date => {
  const [year, month, day] = dayKey.split('-').map(Number)
  return new Date(year, month - 1, day, 0, minutes)
}

export const addDays = (dayKey: string, count: number): string => {
  const date = dayKeyToDate(dayKey)
  date.setDate(date.getDate() + count)
  return localDayKey(date)
}

/**
 * Parse backend compact UTC format "YYYYMMDDTHHmmSSZ" into a JavaScript Date.
 * Example: "20260511T090000Z" → new Date("2026-05-11T09:00:00Z")
 */
export function parseCompactUtc(compact: string): Date {
  const clean = compact.replace(
    /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/,
    '$1-$2-$3T$4:$5:$6Z'
  )
  return new Date(clean)
}

/** Days of free/busy loaded at once: two whole weeks. */
const WINDOW_DAYS = 14

/**
 * Period to ask the server for around a day: two weeks from its Monday, so
 * changing the time or the day of an event rarely needs a new request.
 */
export function getFreeBusyWindow(
  dayKey: string,
  timeZone: string
): { start: string; end: string } {
  const daysSinceMonday = (dayKeyToDate(dayKey).getDay() + 6) % 7
  const first = addDays(dayKey, -daysSinceMonday)
  const instant = (key: string) =>
    fromWallClock(dayKeyToDate(key), timeZone).toISOString()
  return { start: instant(first), end: instant(addDays(first, WINDOW_DAYS)) }
}

export interface PersonPeriod {
  start: Date
  end: Date
  tentative: boolean
}

export interface PersonFreeBusy {
  member: TeamMember
  /** Null when the server gave no answer: not to be shown as free. */
  periods: PersonPeriod[] | null
}

/** Periods taken by each attendee, from the backend free/busy answer. */
export function getPeopleFreeBusy(
  attendeesMap: Record<
    string,
    { periods: { start: string; end: string; type: string }[] }
  >,
  teamMembers: TeamMember[],
  /**
   * Stored bounds and attendees of the event being edited: it is not its own
   * conflict for the people it already invites.
   */
  own: { start: Date; end: Date; emails: string[] } | null = null
): PersonFreeBusy[] {
  const normalize = (email: string) => email.trim().toLowerCase()
  const periodsByEmail = new Map(
    Object.entries(attendeesMap).map(([uid, value]) => [
      normalize(uid),
      value.periods,
    ])
  )
  const invited = new Set(own?.emails.map(normalize))

  return teamMembers.map((member) => {
    const email = normalize(member.email)
    const periods = periodsByEmail.get(email)
    if (!periods) return { member, periods: null }
    return {
      member,
      periods: periods
        .filter((period) => period.type !== 'free')
        .map((period) => ({
          start: parseCompactUtc(period.start),
          end: parseCompactUtc(period.end),
          tentative: period.type === 'tentative',
        }))
        .filter(
          (period) =>
            !(
              own &&
              invited.has(email) &&
              period.start.getTime() === own.start.getTime() &&
              period.end.getTime() === own.end.getTime()
            )
        ),
    }
  })
}

const overlaps = (period: PersonPeriod, start: Date, end: Date) =>
  period.start < end && period.end > start

export interface AttendeeAvailability {
  /** Attendees with something else at the time of the event. */
  busy: TeamMember[]
  /** Attendees with only something unconfirmed at that time. */
  tentative: TeamMember[]
  /** Attendees whose calendar cannot be read (external address…). */
  unknown: TeamMember[]
}

/** Who can attend between two instants. */
export function getAttendeeAvailability(
  people: PersonFreeBusy[],
  start: Date,
  end: Date
): AttendeeAvailability {
  const result: AttendeeAvailability = { busy: [], tentative: [], unknown: [] }
  for (const { member, periods } of people) {
    if (!periods) {
      result.unknown.push(member)
      continue
    }
    const taken = periods.filter((period) => overlaps(period, start, end))
    if (taken.some((period) => !period.tentative)) result.busy.push(member)
    else if (taken.length > 0) result.tentative.push(member)
  }
  return result
}

/** Minutes from midnight covered on a day. */
export interface DaySpan {
  from: number
  to: number
}

/** Part of a period falling on a day of `timeZone`, or null when none does. */
export function toDaySpan(
  start: Date,
  end: Date,
  dayKey: string,
  timeZone: string
): DaySpan | null {
  const minutesOnDay = (instant: Date) => {
    const wall = toWallClock(instant, timeZone)
    const key = localDayKey(wall)
    if (key < dayKey) return 0
    if (key > dayKey) return DAY_MINUTES
    return wall.getHours() * 60 + wall.getMinutes()
  }
  const from = minutesOnDay(start)
  const to = minutesOnDay(end)
  return to > from ? { from, to } : null
}

/**
 * Hours drawn: the working day with an hour on each side, widened to hold the
 * whole event when it is outside.
 */
export function getVisibleRange(
  workingHours: WorkingHours,
  event: DaySpan | null
): DaySpan {
  const from = Math.max(0, workingHours.start - 1) * 60
  const to = Math.min(24, workingHours.end + 2) * 60
  if (!event) return { from, to }
  return {
    from: Math.min(from, Math.floor(event.from / 60) * 60),
    to: Math.max(to, Math.ceil(event.to / 60) * 60),
  }
}

/**
 * First time after `after`, within working hours, when everyone whose
 * calendar is known is free for `durationMinutes`. Null when there is none
 * before `until`, or when no calendar is known.
 */
export function findNextFreeSlot({
  people,
  durationMinutes,
  after,
  until,
  timeZone,
  workingHours,
  workingDays = DEFAULT_WORKING_DAYS,
  now = new Date(),
}: {
  people: PersonFreeBusy[]
  durationMinutes: number
  after: Date
  until: Date
  timeZone: string
  workingHours: WorkingHours
  workingDays?: number[]
  now?: Date
}): Date | null {
  const known = people.flatMap((person) =>
    person.periods ? [person.periods] : []
  )
  if (known.length === 0) return null

  const durationMs = durationMinutes * 60 * 1000
  const earliest = after > now ? after : now
  const lastStart = (workingHours.end + 1) * 60 - durationMinutes
  const lastDay = localDayKey(toWallClock(until, timeZone))
  for (
    let day = localDayKey(toWallClock(earliest, timeZone));
    day <= lastDay;
    day = addDays(day, 1)
  ) {
    if (!workingDays.includes(dayKeyToDate(day).getDay())) continue
    for (
      let minutes = workingHours.start * 60;
      minutes <= lastStart;
      minutes += SLOT_MINUTES
    ) {
      const start = fromWallClock(dayKeyToDate(day, minutes), timeZone)
      const end = new Date(start.getTime() + durationMs)
      if (start <= earliest) continue
      if (end > until) return null
      if (
        known.every((periods) =>
          periods.every((period) => !overlaps(period, start, end))
        )
      ) {
        return start
      }
    }
  }
  return null
}
