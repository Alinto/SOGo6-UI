import type {
  AttendanceStatus,
  CalendarEvent,
  ResourceBookingError,
} from '@/features/calendars/calendars-types'
import { usePostEventAttendanceMutation } from '@/features/calendars/store/calendars-api'
import { parseResourceBookingError } from '@/features/calendars/utils/resource-booking'
import { useAppSelector } from '@/lib/redux/hooks'
import { useCallback, useState } from 'react'

export const RSVP_STATUSES: AttendanceStatus[] = [
  'accepted',
  'tentative',
  'declined',
]

/** An answer refused because a resource invited with the event is booked. */
interface BookingRefusal {
  status: AttendanceStatus
  recurrenceId?: string
  error: ResourceBookingError
}

export function useEventAttendance(event: CalendarEvent | null | undefined) {
  const currentUserEmail = useAppSelector((state) => state.auth.user?.email)
  const [postAttendance, { isLoading: isAttendanceLoading }] =
    usePostEventAttendanceMutation()
  const [bookingRefusal, setBookingRefusal] = useState<BookingRefusal | null>(
    null
  )

  const normalizedUserEmail = currentUserEmail?.trim().toLowerCase() ?? ''

  const rawAttendeeStatus = event?.attendees?.find(
    (a) => a.email.trim().toLowerCase() === normalizedUserEmail
  )?.status

  /** Map ICS needs-action to no highlighted RSVP button until user responds. */
  const currentAttendeeStatus =
    rawAttendeeStatus === 'needs-action' ? undefined : rawAttendeeStatus

  const isAttendee = Boolean(
    normalizedUserEmail &&
    event?.attendees?.some(
      (a) => a.email.trim().toLowerCase() === normalizedUserEmail
    )
  )

  const eventKey =
    typeof event?.key === 'string' && event.key.length > 0
      ? event.key
      : typeof event?.id === 'string' && event.id.length > 0
        ? event.id
        : undefined

  const eventRecurrenceId = event?.recurrence_id ?? undefined
  const eventSequence = event?.sequence ?? 0

  const answer = useCallback(
    async (status: AttendanceStatus, recurrenceId?: string, force = false) => {
      if (!eventKey) return
      const recurrence_id = recurrenceId ?? eventRecurrenceId
      try {
        await postAttendance({
          eventKey,
          status,
          sequence: eventSequence,
          recurrence_id,
          ...(force ? { force: true } : {}),
        }).unwrap()
      } catch (rejection) {
        // Accepting books the resources invited with the event: nothing was
        // saved, let the user see the conflicts (other errors are notified).
        const error = parseResourceBookingError(rejection)
        if (!error) throw rejection
        setBookingRefusal({ status, recurrenceId: recurrence_id, error })
      }
    },
    [eventRecurrenceId, eventSequence, eventKey, postAttendance]
  )

  const handleAttendance = useCallback(
    (status: AttendanceStatus, recurrenceId?: string) =>
      answer(status, recurrenceId),
    [answer]
  )

  /** Answers again, booking the resources anyway (when they all allow it). */
  const forceAttendance = useCallback(async () => {
    const refusal = bookingRefusal
    setBookingRefusal(null)
    if (!refusal) return
    await answer(refusal.status, refusal.recurrenceId, true)
  }, [answer, bookingRefusal])

  const dismissBookingRefusal = useCallback(() => setBookingRefusal(null), [])

  return {
    currentUserEmail,
    normalizedUserEmail,
    currentAttendeeStatus,
    isAttendee,
    eventKey,
    handleAttendance,
    isAttendanceLoading,
    bookingRefusal: bookingRefusal?.error ?? null,
    forceAttendance,
    dismissBookingRefusal,
  }
}
