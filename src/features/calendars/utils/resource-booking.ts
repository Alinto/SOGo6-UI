import type {
  AttendeeUserType,
  ResourceBookingError,
  ResourceConflict,
} from '../calendars-types'

/** Server error: a resource is already booked; `force: true` may book it anyway (HTTP 409). */
export const RESOURCE_BUSY_CODE = 'S000646'
/** Server error: a resource has reached its maximum bookings, never forced (HTTP 409). */
export const RESOURCE_MAX_BOOKINGS_CODE = 'S000647'

const BOOKING_ERROR_CODES = new Set([
  RESOURCE_BUSY_CODE,
  RESOURCE_MAX_BOOKINGS_CODE,
])

/** True when the attendee is a resource (room, equipment...), not a person. */
export function isResourceAttendee(attendee: {
  cutype?: AttendeeUserType
}): boolean {
  return attendee.cutype === 'resource' || attendee.cutype === 'room'
}

function isConflict(value: unknown): value is ResourceConflict {
  const conflict = value as Partial<ResourceConflict> | null
  return (
    typeof conflict?.resource_email === 'string' &&
    typeof conflict?.date_start === 'string' &&
    typeof conflict?.date_end === 'string'
  )
}

/**
 * Reads a refused resource booking from a failed event save or attendance
 * answer: the `unwrap()` rejection (`{ status, data }`) or the
 * `onQueryStarted` one (`{ error: { status, data } }`). Null for any other error.
 */
export function parseResourceBookingError(
  rejection: unknown
): ResourceBookingError | null {
  const raw = rejection as
    | { data?: unknown; error?: { data?: unknown } }
    | null
    | undefined
  const data = (raw?.error?.data ?? raw?.data) as
    | { error_code?: unknown; conflicts?: unknown }
    | null
    | undefined
  const errorCode = data?.error_code
  if (typeof errorCode !== 'string' || !BOOKING_ERROR_CODES.has(errorCode)) {
    return null
  }
  const conflicts = Array.isArray(data?.conflicts)
    ? data.conflicts.filter(isConflict).map((conflict) => ({
        ...conflict,
        resource_name: conflict.resource_name || conflict.resource_email,
        forceable: conflict.forceable === true,
      }))
    : []
  return {
    error_code: errorCode,
    conflicts,
    forceable:
      errorCode === RESOURCE_BUSY_CODE &&
      conflicts.every((conflict) => conflict.forceable),
  }
}

/** Server refusals of an event save because of a resource, and what to tell the user. */
const RESOURCE_REFUSAL_MESSAGES: Record<string, string> = {
  // The user cannot see the calendar of one of the resources, so cannot book it (HTTP 403).
  S000645: 'calendar_event_resource.error.access_denied.string',
  // Another request is booking one of the resources: saving again shortly works (HTTP 409).
  S000650: 'calendar_event_resource.error.locked.string',
}

/**
 * Message key of a save refused because of a resource without conflicts to
 * show (no access to it, or being booked by another request), from the
 * `onQueryStarted` rejection. Null for any other error.
 */
export function resourceRefusalMessage(rejection: unknown): string | null {
  const code = (rejection as { error?: { data?: { error_code?: unknown } } })
    ?.error?.data?.error_code
  return typeof code === 'string' ? RESOURCE_REFUSAL_MESSAGES[code] ?? null : null
}
