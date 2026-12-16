/** RFC 5545 PARTSTAT values the server sends (AttendeeStatus). */
export type AttendeeParticipationStatus =
  | 'needs-action'
  | 'accepted'
  | 'declined'
  | 'tentative'
  | 'delegated'

/** RFC 5545 CUTYPE values the server sends (CalUserType). */
export type AttendeeUserType =
  | 'individual'
  | 'group'
  | 'resource'
  | 'room'
  | 'unknown'

// Event attendee/participant
export interface EventAttendee {
  email: string
  name?: string
  role?: 'required' | 'optional' | 'chair' | 'non-participant'
  status?: AttendeeParticipationStatus
  rsvp?: boolean
  /** 'resource' / 'room' for a booked resource (room, equipment...). */
  cutype?: AttendeeUserType
}

// Recurrence rule (RRULE)
export interface EventRecurrence {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'
  interval?: number
  count?: number
  until?: string // ISO date
  by_day?: string[] // ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
  by_month_day?: number[]
  by_month?: number[]
}

// Event reminder/alarm
export interface EventReminder {
  method: 'email' | 'popup'
  minutes_before: number
}

// Calendar event
export interface CalendarEvent {
  key?: string
  id: string | null
  calendar_key?: string
  calendar_id: string | null
  uid?: string // iCalendar UID
  title: string
  description?: string
  location?: string
  date_start?: string // Backend ISO datetime
  date_end?: string // Backend ISO datetime
  all_day: boolean
  timezone?: string

  // Status and visibility
  status?: 'confirmed' | 'tentative' | 'cancelled'
  visibility?: 'public' | 'private' | 'confidential'
  show_as?: 'free' | 'busy' | 'tentative' | 'out-of-office'

  // Participants
  organizer?: EventAttendee
  attendees?: EventAttendee[]

  // Recurrence
  recurrence?: EventRecurrence
  recurrence_rule?: EventRecurrence | null
  recurrence_id?: string | null
  recurrence_range?: 'ONE' | 'THISANDFUTURE' | 'ALL' | null
  /** Master EXDATE list (ISO datetimes). */
  recurrence_exceptions?: string[]
  /**
   * UI only: bounds of the series master when this event is an expanded
   * occurrence (date_start/date_end then hold the occurrence bounds).
   */
  series_date_start?: string | null
  series_date_end?: string | null

  // Reminders
  reminders?: EventReminder[]

  // Metadata
  created_at: string
  updated_at: string
  sequence?: number // Version number for updates

  // Attachments and links
  attachments?: Array<{
    filename: string
    mime_type: string
    url: string
    size?: number
  }>
  conference_data?: {
    type: 'hangoutsMeet' | 'zoom' | 'teams' | 'custom'
    url: string
    conference_id?: string
    entry_points?: Array<{
      type: 'video' | 'phone' | 'sip'
      uri: string
      label?: string
    }>
  }

  // Additional properties
  color?: string
  categories?: string[]
  related_to?: string[]
  url?: string | null
  transparency?: 'opaque' | 'transparent'
  locked?: boolean
  source?: string // URL for imported events

  /**
   * Rights of the connected user on this event (GET /events/{event_key}).
   * `public` / `confidential` / `private` hold the level granted for the
   * event's own classification (`visibility`); when absent, fall back to
   * the calendar's rights.
   */
  rights?: CalendarShareRights
}

export interface CalendarEventsResponse {
  events: CalendarEvent[]
  next_page_token?: string
  total_count?: number
}

export type CalendarEventQueryArgs = {
  start_date_time?: string
  end_date_time?: string
  search?: string
}

export type CalendarEventCreateBody = {
  title: string
  date_start: string
  date_end: string
  description?: string
  location?: string
  all_day?: boolean
  timezone?: string
  status?: 'confirmed' | 'tentative' | 'cancelled'
  visibility?: 'public' | 'private' | 'confidential'
  show_as?: 'busy' | 'free' | 'out-of-office' | 'tentative'
  url?: string
  color?: string
  categories?: string[]
  attendees?: EventAttendee[]
  reminders?: EventReminder[]
  recurrence_rule?: {
    frequency: string
    interval?: number
    until?: string
    count?: number
    by_day?: string[]
    by_month_day?: number[]
    by_month?: number[]
    week_start?: string
  } | null
  /** Book the resources even if already booked, when they allow it. */
  force?: boolean
}

export type CalendarEventUpdateBody = Omit<
  Partial<CalendarEventCreateBody>,
  'description' | 'location' | 'url'
> & {
  /** null clears the field (PATCH keeps absent keys). */
  description?: string | null
  location?: string | null
  url?: string | null
  /**
   * Moves the whole event (every occurrence, whatever the recurrence scope)
   * to this calendar. The response carries the event's new key.
   */
  calendar_key?: string
  recurrence_id?: string
  recurrence_range?: 'ONE' | 'THISANDFUTURE' | 'ALL'
  recurrence_exceptions?: string[]
}

export interface ApiCalendarEventResponse {
  data: CalendarEvent
  error_code: string
  error_msg: string
}

export interface ApiCalendarEventsResponse {
  data: {
    events: CalendarEvent[]
    total_count: number
  }
  error_code: string
  error_msg: string
}

export type Calendar = {
  // --- Real backend fields (CalendarSchema) ---
  key?: string
  name: string
  color?: string
  description: string | null
  timezone?: string
  is_default?: boolean
  source_type?: string
  ctag?: number
  share_token?: string | null
  public_url?: string | null
  created_at?: string
  updated_at?: string

  // --- Frontend-normalized field ---
  id?: string

  /** Email of the calendar owner; differs from the connected account when shared. */
  owner?: string
  owner_uid?: string
  url?: string // For subscription / external ICS calendars
  event_duration?: number // in minutes
  event_notifications?: EventReminder[]
  all_day_notifications?: EventReminder[]
  show_as_busy?: boolean
  rights?: CalendarShareRights
}

export interface CalendarsResponse {
  personal: Calendar[]
  shared: Calendar[]
  subscriptions: Calendar[]
}

export type CalendarType = 'personal' | 'shared' | 'subscription'

/** Calendar shared with the connected user — GET /shared-calendars item */
export type SharedCalendar = Calendar & {
  owner: string
  name_owner?: string | null
  subscribed: boolean
}

/** User sharing at least one calendar, normalized from GET /shared-calendars/users */
export type SharedCalendarUser = {
  /** Owner email, also the `{email}` segment of GET /shared-calendars/{email} */
  owner: string
  username: string
}

/** GET /shared-calendars/users item as sent by the backend */
export type ApiSharedCalendarUser = {
  mail?: string
  /** Older payloads name the email `owner`. */
  owner?: string
  username?: string | null
}

/** GET /shared-calendars/users `data` payload as sent by the backend */
export interface ApiSharedCalendarUsersResponse {
  users?: ApiSharedCalendarUser[]
  total_count?: number
}

/** Normalized GET /shared-calendars/users payload */
export interface SharedCalendarUsersResponse {
  users: SharedCalendarUser[]
  /** From the `X-Pagination` header; absent when the backend does not send it. */
  total_count?: number
  total_pages?: number
}

/** GET /shared-calendars/users query params */
export type SharedCalendarUsersQueryArg = {
  page: number
  page_size: number
  search?: string
}

/** GET /shared-calendars/{owner} `data` payload (not paginated) */
export interface SharedCalendarsResponse {
  calendars: SharedCalendar[]
}

/** PUT /shared-calendars/{key} — sent as `{ subscribe: 1 | 0 }` */
export type SharedCalendarSubscriptionArg = {
  key: string
  subscribe: boolean
}

/** POST /calendars — matches backend CalendarCreateSchema */
export type CalendarCreateBody = {
  name: string
  color?: string
  description?: string | null
  timezone?: string
}

export type CalendarUpdateBody = {
  name?: string
  color?: string
  description?: string | null
  timezone?: string
  is_default?: boolean
}

export type ApiCalendarsResponse = {
  data: { calendars: Calendar[]; total_count: number }
  error_code: string
  error_msg: string
}

export type ApiCalendarResponse = {
  data: Calendar
  error_code: string
  error_msg: string
}

// ─── FreeBusy types ───────────────────────────────────────────────────────────

/**
 * Values returned by the backend (FreeBusyType.py).
 * Includes `no_info` for slots with no data on the frontend.
 */
export type FreeBusyPeriodType =
  | 'busy'
  | 'tentative'
  | 'unavailable'
  | 'no_info'

export interface FreeBusyPeriod {
  /** Compact UTC backend format: "YYYYMMDDTHHmmSSZ", e.g. "20260511T090000Z" */
  start: string
  end: string
  type: FreeBusyPeriodType
  title?: string | null
}

export interface FreeBusyAttendeeResult {
  periods: FreeBusyPeriod[]
}

/** Exact shape of `data` in the backend FreeBusyDataSchema response */
export interface FreeBusyData {
  start: string
  end: string
  /** Map of email/uid → { periods } */
  attendees: Record<string, FreeBusyAttendeeResult>
  is_available: boolean | null
}

/** ApiBaseResponse-style wrapper from the backend */
export interface FreeBusyApiResponse {
  data: FreeBusyData | null
  error_code?: string | null
  error_msg?: string | null
}

/** Request body sent to the backend (FreeBusyRequestSchema) */
export interface FreeBusyRequest {
  target_uids: string[] // participant emails / uids
  start: string // ISO 8601 UTC, e.g. "2026-05-11T00:00:00Z"
  end: string // ISO 8601 UTC, e.g. "2026-05-11T23:59:59Z"
}

/**
 * Internal attendee shape for AttendeeInput and FreeBusyTimeline.
 * Distinct from EventAttendee — do not change EventAttendee for this.
 */
export interface AttendeeInputItem {
  email: string
  name?: string
  status?: AttendeeParticipationStatus
}

// ─── Resources ───────────────────────────────────────────────────────────────

/**
 * Resource (room, equipment...) that can be invited to an event, from
 * GET /shared-addressbooks/resources (shown when the profile `ui.HAS_RESOURCES`).
 */
export interface CalendarResource {
  uid: string
  name: string
  /** Address to invite. */
  email: string
  /** Extra information (US_RESOURCE_EXTRA_INFO), empty if not set. */
  description?: string
  /** Kind of resource (US_FIELD_KIND), empty if not set. */
  kind?: string
  /** Simultaneous bookings: 0 no limit, N at most N, -1 one but it can be forced. */
  max_bookings?: number
}

/** GET /shared-addressbooks/resources `data` payload as sent by the backend */
export interface ApiCalendarResourcesResponse {
  resources?: CalendarResource[]
}

export interface CalendarResourcesQueryArg {
  search?: string
  page?: number
  page_size?: number
}

/** A booking preventing a resource from accepting the event (HTTP 409). */
export interface ResourceConflict {
  resource_email: string
  resource_name: string
  date_start: string
  date_end: string
  /** True when saving again with `force: true` books the resource anyway. */
  forceable: boolean
}

/** Refused booking: the error and the bookings in the way. Nothing was saved. */
export interface ResourceBookingError {
  error_code: string
  conflicts: ResourceConflict[]
  /** Saving again with `force: true` would book every resource. */
  forceable: boolean
}

export type AttendanceStatus =
  | 'accepted'
  | 'declined'
  | 'tentative'
  | 'delegated'

export interface AttendanceBody {
  status: AttendanceStatus
  recurrence_id?: string
}

export interface ExternalCalendarCreateBody {
  name: string
  url: string
  color?: string | null
  sync_interval_minutes?: number
}

export interface ExternalCalendarUpdateBody {
  name?: string
  color?: string | null
  sync_config?: {
    url?: string
    sync_interval_minutes?: number
  }
}

export interface CalendarSyncStatus {
  sync_status: 'undefined' | 'pending' | 'running' | 'completed' | 'failed'
  last_sync: string | null
  sync_error: string | null
}

export interface CalendarSyncResult {
  inserted: number
  updated: number
  deleted: number
  total: number
}

/** Bucket of GET/PATCH /preferences/folders: calendars I own vs. the others. */
export type CalendarFolderScope = 'OWNER' | 'SUBS'

export interface FolderDisplayPreference {
  display: boolean
}

/** GET/PATCH /preferences/folders — a PATCH body only holds the changed entries. */
export interface FolderPreferences {
  CALENDAR?: Partial<
    Record<CalendarFolderScope, Record<string, FolderDisplayPreference>>
  >
}

export interface ApiDataResponse<T> {
  data: T
  error_code?: string | null
  error_msg?: string | null
}

/**
 * SOGo classic calendar ACL permission level for one event classification.
 * Distinct from CalendarEvent['visibility'] (an event's own classification) —
 * this is the *right* an ACL grantee has for events of a given classification.
 */
export type CalendarShareLevel =
  | 'none'
  | 'view-date-time'
  | 'view-all'
  | 'modify'

/**
 * Per-classification rights map + the two standalone (non-classification)
 * booleans.
 */
export interface CalendarShareRights {
  public: CalendarShareLevel
  confidential: CalendarShareLevel
  private: CalendarShareLevel
  can_create_objects: boolean
  can_erase_objects: boolean
}

/**
 * 'any-authenticated-user' is the pseudo-entry granting access to anyone
 * logged in (gated by SOGO_D_FOLDER_DISABLE_SHARING_ANY_AUTH), mirroring
 * FolderShareUserClass from the mail feature. No 'public-user' class exists
 * for calendars (no anonymous/public sharing concept here).
 */
export type CalendarShareUserClass = 'normal-user' | 'any-authenticated-user'

export interface CalendarShareUser {
  uid: string
  c_email?: string
  userClass: CalendarShareUserClass
  isGroup?: number
  rights: CalendarShareRights
}

export interface CalendarShareData {
  users: Record<
    string,
    {
      uid: string
      c_email?: string
      userClass: CalendarShareUserClass
      rights: CalendarShareRights
    }
  >
}

export type CalendarSubscription = {
  share_token?: string | null
  public_url?: string | null
}

export type CalendarReminder = {
  event_key: string
  title?: string
  location?: string
  date_start?: string
  date_end?: string
  method?: string
  minutes_before?: number
  trigger_at: string
}

/** Default calendar color used across the calendar feature. */
export const DEFAULT_CALENDAR_COLOR = '#3B82F6'
