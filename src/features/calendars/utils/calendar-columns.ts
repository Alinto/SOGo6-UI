import type {
  Calendar,
  CalendarEvent,
} from '@/features/calendars/calendars-types'
import {
  isSharedWithMe,
  isSubscriptionCalendar,
} from '@/features/calendars/utils/calendar-source-type'
import { findCalendarByRef } from '@/features/calendars/utils/event-permissions'
import { isCalendarWritable } from '@/features/calendars/utils/is-calendar-writable'
import { sortByOwnerThenName } from '@/lib/utils/owner'

export interface GroupedCalendars {
  personals: Calendar[]
  shared: Calendar[]
  subscriptions: Calendar[]
}

/**
 * Sidebar sections: personal calendars (in API order), calendars shared with
 * the user (by owner, then name) and subscriptions (in API order).
 */
export function groupCalendarsBySection(
  calendars: readonly Calendar[] | undefined,
  isOtherOwner: (owner?: string | null) => boolean
): GroupedCalendars {
  const list = calendars ?? []
  // Anything that is neither shared nor a subscription is a personal calendar.
  const isShared = (calendar: Calendar) =>
    isSharedWithMe(calendar, isOtherOwner)
  const nonSubscriptions = list.filter(
    (calendar) => !isSubscriptionCalendar(calendar)
  )
  return {
    personals: nonSubscriptions.filter((calendar) => !isShared(calendar)),
    shared: sortByOwnerThenName(nonSubscriptions.filter(isShared)),
    subscriptions: list.filter(isSubscriptionCalendar),
  }
}

/** A column of the day-by-calendar view: one displayed calendar. */
export interface CalendarColumn {
  /** Calendar key (or id), also the key of the calendar color map. */
  id: string
  title: string
  color?: string
  /** No event can be created in this calendar (subscription or read-only share). */
  readOnly: boolean
  calendar: Calendar
}

function calendarRef(calendar: Calendar): string | undefined {
  return calendar.key ?? calendar.id
}

/** Columns of the displayed calendars, in sidebar order. */
export function getCalendarColumns(
  calendars: readonly Calendar[] | undefined,
  isOtherOwner: (owner?: string | null) => boolean,
  isCalendarVisible: (calendarId: string) => boolean
): CalendarColumn[] {
  const { personals, shared, subscriptions } = groupCalendarsBySection(
    calendars,
    isOtherOwner
  )
  return [...personals, ...shared, ...subscriptions].flatMap((calendar) => {
    const id = calendarRef(calendar)
    if (!id || !isCalendarVisible(id)) return []
    return [
      {
        id,
        title: calendar.name || id,
        color: calendar.color,
        readOnly: !isCalendarWritable(calendar),
        calendar,
      },
    ]
  })
}

/**
 * Column holding an event: its calendar's key, matched by key or id like
 * findCalendarByRef, or its raw calendar reference for an unknown calendar.
 */
export function getEventColumnId(
  event: Pick<CalendarEvent, 'calendar_id' | 'calendar_key'>,
  calendars: Calendar[] | undefined
): string {
  const ref = event.calendar_id || event.calendar_key || ''
  const calendar = findCalendarByRef(calendars, ref)
  return (calendar && calendarRef(calendar)) ?? ref
}

/**
 * Whether a drop lands in another calendar's column. The API cannot move an
 * event to another calendar (PATCH /events/{key} has no calendar_key), so such
 * a drop must be refused.
 */
export function isDropInOtherCalendar(
  event: Pick<CalendarEvent, 'calendar_id' | 'calendar_key'>,
  targetColumnId: string | number | undefined,
  calendars: Calendar[] | undefined
): boolean {
  if (targetColumnId === undefined || targetColumnId === null) return false
  return String(targetColumnId) !== getEventColumnId(event, calendars)
}
