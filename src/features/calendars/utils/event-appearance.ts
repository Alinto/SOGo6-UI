import type { CalendarEvent } from '@/features/calendars/calendars-types'

/** How an event is drawn: each one has its own look in every view. */
export type EventDisplayState =
  | 'confirmed'
  | 'tentative'
  | 'unanswered'
  | 'declined'
  | 'cancelled'

/**
 * State to draw for an event. A cancelled event stays cancelled whatever the
 * answer; then the answer of the connected user (`userEmail`) comes before
 * the status set by the organizer.
 */
export function getEventDisplayState(
  event: Pick<CalendarEvent, 'status' | 'attendees'>,
  userEmail?: string | null
): EventDisplayState {
  if (event.status === 'cancelled') return 'cancelled'

  const email = userEmail?.trim().toLowerCase()
  const answer = email
    ? event.attendees?.find(
        (attendee) => attendee.email.trim().toLowerCase() === email
      )?.status
    : undefined
  if (answer === 'declined') return 'declined'
  if (answer === 'needs-action') return 'unanswered'
  if (answer === 'tentative' || event.status === 'tentative') {
    return 'tentative'
  }
  return 'confirmed'
}

/** Events that will not take place for the user: struck through and faded. */
export function isEventStruck(state: EventDisplayState): boolean {
  return state === 'cancelled' || state === 'declined'
}
