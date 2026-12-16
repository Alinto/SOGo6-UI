import {
  type ParsedPagination,
  parseXPaginationFromMeta,
} from '@/features/address_books/utils/parse-x-pagination'
import {
  ANY_AUTHENTICATED_UID,
  defaultCalendarShareRights,
} from '@/features/calendars/utils/calendar-permission-mapping'
import type { ContactJobEnqueueResponse } from '@/features/jobs/jobs-api-types'
import { unwrapJobId } from '@/features/jobs/utils/unwrap-job-data'
import { addNotification } from '@/features/notifications'
import { createApiNotificationHandler } from '@/features/notifications/api-notification-handler'
import { USER_CLASS_ANY, USER_CLASS_USER } from '@/lib/constants/user-class'
import {
  CALENDARS_SLICE,
  CALENDAR_EVENTS_SLICE,
  CALENDAR_REMINDERS_SLICE,
  CALENDAR_SHARE_SLICE,
  CALENDAR_SYNC_SLICE,
  FOLDER_PREFERENCES_SLICE,
  SHARED_CALENDARS_SLICE,
  apiSlice,
} from '@/lib/redux/api/api-slice'
import type { UnknownAction } from '@reduxjs/toolkit'
import { BaseQueryFn, EndpointBuilder, skipToken } from '@reduxjs/toolkit/query'
import type {
  ApiCalendarEventResponse,
  ApiCalendarEventsResponse,
  ApiCalendarResourcesResponse,
  ApiCalendarResponse,
  ApiCalendarsResponse,
  ApiDataResponse,
  ApiSharedCalendarUsersResponse,
  AttendanceStatus,
  Calendar,
  CalendarCreateBody,
  CalendarEvent,
  CalendarEventCreateBody,
  CalendarEventUpdateBody,
  CalendarEventsResponse,
  CalendarFolderScope,
  CalendarReminder,
  CalendarResource,
  CalendarResourcesQueryArg,
  CalendarShareData,
  CalendarShareRights,
  CalendarShareUser,
  CalendarSubscription,
  CalendarSyncResult,
  CalendarSyncStatus,
  CalendarUpdateBody,
  CalendarsResponse,
  EventRecurrence,
  ExternalCalendarCreateBody,
  ExternalCalendarUpdateBody,
  FolderDisplayPreference,
  FolderPreferences,
  FreeBusyApiResponse,
  FreeBusyRequest,
  SharedCalendar,
  SharedCalendarSubscriptionArg,
  SharedCalendarUser,
  SharedCalendarUsersQueryArg,
  SharedCalendarUsersResponse,
  SharedCalendarsResponse,
} from '../calendars-types'
import { DEFAULT_CALENDAR_COLOR } from '../calendars-types'
import { parseResourceBookingError } from '../utils/resource-booking'
import { patchEventInCachedTimeRangeQueries } from './calendars-events-cache'

/** Server error when the event was revised after the client read it (HTTP 409). */
const EVENT_REVISION_OBSOLETE_CODE = 'S000629'

function isEventRevisionObsolete(rejection: unknown): boolean {
  const error = (rejection as { error?: { data?: { error_code?: unknown } } })
    ?.error
  return error?.data?.error_code === EVENT_REVISION_OBSOLETE_CODE
}

/** Server refusals of an event move to another calendar, and what to tell the user. */
const EVENT_MOVE_ERROR_MESSAGES: Record<string, string> = {
  // The target calendar already holds this event.
  S000633: 'calendar_event_move.error.duplicate.string',
  // A received invitation stays with its owner.
  S000634: 'calendar_event_move.error.invitation_owner.string',
  // Missing right on one of the calendars, or event not fully visible.
  S000620: 'calendar_event_move.error.access_denied.string',
}

/** Notify the outcome of a PATCH that moves an event to another calendar. */
async function notifyMoveCalendarEvent(
  dispatch: (action: UnknownAction) => unknown,
  queryFulfilled: Promise<unknown>
) {
  try {
    await queryFulfilled
    dispatch(
      addNotification({
        type: 'success',
        title: 'calendar_event_move.success.title.string',
        message: 'calendar_event_move.success.message.string',
        duration: 3000,
      })
    )
  } catch (rejection) {
    const code = (rejection as { error?: { data?: { error_code?: unknown } } })
      ?.error?.data?.error_code
    dispatch(
      addNotification({
        type: 'error',
        title: 'calendar_event_move.error.title.string',
        message:
          (typeof code === 'string' && EVENT_MOVE_ERROR_MESSAGES[code]) ||
          'calendar_event_update.error.message.string',
        duration: 6000,
      })
    )
  }
}

const calendarUrl = (key: string) => `calendars/${encodeURIComponent(key)}`

export function exportCalendarQuery(calendarKey: string) {
  return {
    url: `${calendarUrl(calendarKey)}/export`,
    method: 'GET' as const,
  }
}

export function importCalendarQuery(calendarKey: string, file: File) {
  const body = new FormData()
  body.append('file', file)
  return {
    url: `${calendarUrl(calendarKey)}/import`,
    method: 'POST' as const,
    body,
  }
}

export function enableCalendarSubscriptionQuery(calendarKey: string) {
  return {
    url: `${calendarUrl(calendarKey)}/subscription`,
    method: 'POST' as const,
  }
}

export function revokeCalendarSubscriptionQuery(calendarKey: string) {
  return {
    url: `${calendarUrl(calendarKey)}/subscription`,
    method: 'DELETE' as const,
  }
}

export function remindersQuery(args: { method: string; lookahead: number }) {
  return {
    url: 'reminders',
    method: 'GET' as const,
    params: args,
  }
}
const calendarShareUrl = (key: string) => `${calendarUrl(key)}/share`
const externalCalendarUrl = (key: string) =>
  `external-calendars/${encodeURIComponent(key)}`
const externalCalendarSyncUrl = (key: string) =>
  `${externalCalendarUrl(key)}/sync`
const calendarEventsUrl = (key: string) =>
  `calendars/${encodeURIComponent(key)}/events`
const eventUrl = (eventKey: string) => `events/${encodeURIComponent(eventKey)}`
const FOLDER_PREFERENCES_URL = 'preferences/folders'

type FolderPreferenceSnapshot = {
  scope: CalendarFolderScope
  key: string
  previous?: FolderDisplayPreference
}

/**
 * Merges a PATCH body (CALENDAR.OWNER|SUBS entries) into the cached
 * preferences, one calendar at a time. Returns the previous values so a failed
 * PATCH can restore only its own calendars, not changes made since.
 */
function mergeFolderPreferences(
  draft: FolderPreferences,
  patch: FolderPreferences
): FolderPreferenceSnapshot[] {
  const snapshots: FolderPreferenceSnapshot[] = []
  if (!patch.CALENDAR) return snapshots
  draft.CALENDAR ??= {}
  for (const [scope, entries] of Object.entries(patch.CALENDAR) as [
    CalendarFolderScope,
    Record<string, FolderDisplayPreference> | undefined,
  ][]) {
    if (!entries) continue
    const draftEntries = (draft.CALENDAR[scope] ??= {})
    for (const [key, value] of Object.entries(entries)) {
      const previous = draftEntries[key]
      snapshots.push({
        scope,
        key,
        previous: previous ? { ...previous } : undefined,
      })
      draftEntries[key] = value
    }
  }
  return snapshots
}

/** Puts back the entries saved by mergeFolderPreferences, leaving the others as they are. */
function restoreFolderPreferences(
  draft: FolderPreferences,
  snapshots: FolderPreferenceSnapshot[]
) {
  for (const { scope, key, previous } of snapshots) {
    const draftEntries = draft.CALENDAR?.[scope]
    if (!draftEntries) continue
    if (previous) draftEntries[key] = previous
    else delete draftEntries[key]
  }
}
const SHARED_CALENDARS_URL = 'shared-calendars'
/** PUT target to (un)subscribe, and GET target listing an owner's calendars. */
const sharedCalendarUrl = (keyOrOwner: string) =>
  `${SHARED_CALENDARS_URL}/${encodeURIComponent(keyOrOwner)}`

/** Cache entries of the shared calendars dialog. */
const SHARED_CALENDAR_USERS_TAG = {
  type: SHARED_CALENDARS_SLICE,
  id: 'USERS',
} as const
const SHARED_OWNER_CALENDARS_TAG = {
  type: SHARED_CALENDARS_SLICE,
  id: 'OWNER_CALENDARS',
} as const

const createCalendarNotifyMutation =
  (options: {
    successTitle: string
    successMessage: string
    errorTitle: string
    errorMessage: string
  }) =>
  async (
    dispatch: Parameters<typeof createApiNotificationHandler>[0],
    queryFulfilled: Promise<unknown>
  ) => {
    await createApiNotificationHandler(dispatch, options)(undefined, {
      queryFulfilled,
    })
  }

const notifyCreateCalendar = createCalendarNotifyMutation({
  successTitle: 'calendar_create.success.title.string',
  successMessage: 'calendar_create.success.message.string',
  errorTitle: 'calendar_create.error.title.string',
  errorMessage: 'calendar_create.error.message.string',
})

const notifyUpdateCalendar = createCalendarNotifyMutation({
  successTitle: 'calendar_update.success.title.string',
  successMessage: 'calendar_update.success.message.string',
  errorTitle: 'calendar_update.error.title.string',
  errorMessage: 'calendar_update.error.message.string',
})

const notifyDeleteCalendar = createCalendarNotifyMutation({
  successTitle: 'calendar_delete.success.title.string',
  successMessage: 'calendar_delete.success.message.string',
  errorTitle: 'calendar_delete.error.title.string',
  errorMessage: 'calendar_delete.error.message.string',
})

const notifyShareCalendar = createCalendarNotifyMutation({
  successTitle: 'calendar_share.success.title.string',
  successMessage: 'calendar_share.success.message.string',
  errorTitle: 'calendar_share.error.title.string',
  errorMessage: 'calendar_share.error.message.string',
})

function toWireCalendarShareUserClass(
  userClass: CalendarShareUser['userClass']
): string {
  return userClass === 'any-authenticated-user'
    ? USER_CLASS_ANY
    : USER_CLASS_USER
}

/**
 * The real backend sends the wire shape (`user_class`); the fakeApi mock
 * returns the already-normalized app shape (`userClass`) since it stores
 * what its own PUT handler built. Accept either.
 */
interface RawCalendarShareUser {
  uid: string
  c_email?: string
  userClass?: CalendarShareUser['userClass']
  user_class?: string
  rights: CalendarShareUser['rights']
}

function fromWireCalendarShareUserClass(
  userClass?: string
): CalendarShareUser['userClass'] {
  return userClass === USER_CLASS_ANY ? 'any-authenticated-user' : 'normal-user'
}

function normalizeCalendarShareUser(
  raw: RawCalendarShareUser
): CalendarShareUser {
  const userClass =
    raw.userClass ?? fromWireCalendarShareUserClass(raw.user_class)
  return {
    // The backend sends an empty uid/c_email for the "any authenticated
    // user" pseudo-entry; user_class is what actually identifies it, so
    // always key it by the sentinel uid rather than trusting the wire uid.
    uid:
      userClass === 'any-authenticated-user' ? ANY_AUTHENTICATED_UID : raw.uid,
    c_email: raw.c_email,
    userClass,
    rights: raw.rights,
  }
}

const setCalendarShareQuery = ({
  calendarKey,
  users,
}: {
  calendarKey: string
  users: CalendarShareUser[]
}) => ({
  url: calendarShareUrl(calendarKey),
  method: 'PUT' as const,
  body: users.map((u) => {
    const user_class = toWireCalendarShareUserClass(u.userClass)
    return {
      c_email: u.c_email,
      ...(user_class === USER_CLASS_ANY ? {} : { uid: u.uid }),
      user_class,
      rights: u.rights,
    }
  }),
})

const notifySubscribeSharedCalendar = createCalendarNotifyMutation({
  successTitle: 'shared_calendar_subscribe.success.title.string',
  successMessage: 'shared_calendar_subscribe.success.message.string',
  errorTitle: 'shared_calendar_subscribe.error.title.string',
  errorMessage: 'shared_calendar_subscribe.error.message.string',
})

const notifyUnsubscribeSharedCalendar = createCalendarNotifyMutation({
  successTitle: 'shared_calendar_unsubscribe.success.title.string',
  successMessage: 'shared_calendar_unsubscribe.success.message.string',
  errorTitle: 'shared_calendar_unsubscribe.error.title.string',
  errorMessage: 'shared_calendar_unsubscribe.error.message.string',
})

export const getSharedCalendarUsersQuery = ({
  page,
  page_size,
  search,
}: SharedCalendarUsersQueryArg) => {
  const trimmedSearch = search?.trim()
  return {
    url: `${SHARED_CALENDARS_URL}/users`,
    params: {
      page,
      page_size,
      ...(trimmedSearch ? { search: trimmedSearch } : {}),
    },
  }
}

export const getSharedCalendarsByOwnerQuery = (owner: string) =>
  sharedCalendarUrl(owner)

export const updateSharedCalendarSubscriptionQuery = ({
  key,
  subscribe,
}: SharedCalendarSubscriptionArg) => ({
  url: sharedCalendarUrl(key),
  method: 'PUT' as const,
  body: { subscribe: subscribe ? 1 : 0 },
})

const notifyCreateCalendarEvent = createCalendarNotifyMutation({
  successTitle: 'calendar_event_create.success.title.string',
  successMessage: 'calendar_event_create.success.message.string',
  errorTitle: 'calendar_event_create.error.title.string',
  errorMessage: 'calendar_event_create.error.message.string',
})

const notifyUpdateCalendarEvent = createCalendarNotifyMutation({
  successTitle: 'calendar_event_update.success.title.string',
  successMessage: 'calendar_event_update.success.message.string',
  errorTitle: 'calendar_event_update.error.title.string',
  errorMessage: 'calendar_event_update.error.message.string',
})

/**
 * A refused resource booking is shown by the event form (conflicts, force),
 * not by an error toast.
 */
const unlessBookingRefused =
  (notify: ReturnType<typeof createCalendarNotifyMutation>) =>
  async (
    dispatch: Parameters<typeof notify>[0],
    queryFulfilled: Promise<unknown>
  ) => {
    try {
      await queryFulfilled
    } catch (rejection) {
      if (parseResourceBookingError(rejection)) return
    }
    await notify(dispatch, queryFulfilled)
  }

const notifySaveNewCalendarEvent = unlessBookingRefused(
  notifyCreateCalendarEvent
)
const notifySaveCalendarEvent = unlessBookingRefused(notifyUpdateCalendarEvent)

const notifyDeleteCalendarEvent = createCalendarNotifyMutation({
  successTitle: 'calendar_event_delete.success.title.string',
  successMessage: 'calendar_event_delete.success.message.string',
  errorTitle: 'calendar_event_delete.error.title.string',
  errorMessage: 'calendar_event_delete.error.message.string',
})

const notifyCreateExternalCalendar = createCalendarNotifyMutation({
  successTitle: 'external_calendar_create.success.title.string',
  successMessage: 'external_calendar_create.success.message.string',
  errorTitle: 'external_calendar_create.error.title.string',
  errorMessage: 'external_calendar_create.error.message.string',
})

const notifyDeleteExternalCalendar = createCalendarNotifyMutation({
  successTitle: 'external_calendar_delete.success.title.string',
  successMessage: 'external_calendar_delete.success.message.string',
  errorTitle: 'external_calendar_delete.error.title.string',
  errorMessage: 'external_calendar_delete.error.message.string',
})

const notifyTriggerSync = createCalendarNotifyMutation({
  successTitle: 'external_calendar_sync.success.title.string',
  successMessage: 'external_calendar_sync.success.message.string',
  errorTitle: 'external_calendar_sync.error.title.string',
  errorMessage: 'external_calendar_sync.error.message.string',
})

type RemindersPayload = {
  reminders?: CalendarReminder[] | null
  total_count?: number
}

/** The server wraps the list as `data: { reminders, total_count }`. */
export function extractReminders(
  response:
    | ApiDataResponse<RemindersPayload | CalendarReminder[] | null>
    | RemindersPayload
    | CalendarReminder[]
    | null
    | undefined
): CalendarReminder[] {
  const payload = response ? unwrapApiData(response) : null
  if (Array.isArray(payload)) return payload
  return Array.isArray(payload?.reminders) ? payload.reminders : []
}

function unwrapApiData<T>(response: ApiDataResponse<T> | T): T {
  if (response && typeof response === 'object' && 'data' in response) {
    return (response as ApiDataResponse<T>).data
  }
  return response as T
}

// The real backend returns `data` as a bare array of share entries; the
// fakeApi mock returns `data.users` as a Record keyed by uid. Normalize both
// into the Record shape the rest of the app expects.
function normalizeCalendarShareData(data: unknown): CalendarShareData {
  if (Array.isArray(data)) {
    const users: CalendarShareData['users'] = {}
    for (const u of data as RawCalendarShareUser[]) {
      const normalized = normalizeCalendarShareUser(u)
      users[normalized.uid] = normalized
    }
    return { users }
  }
  if (data && typeof data === 'object' && 'users' in data) {
    const users: CalendarShareData['users'] = {}
    for (const [uid, u] of Object.entries(
      (data as { users: Record<string, RawCalendarShareUser> }).users
    )) {
      users[uid] = normalizeCalendarShareUser(u)
    }
    return { users }
  }
  return { users: {} }
}

const attendanceSuccessKeys: Record<
  AttendanceStatus,
  { title: string; message: string }
> = {
  accepted: {
    title: 'calendar_event_attendance.success.accepted.title.string',
    message: 'calendar_event_attendance.success.accepted.message.string',
  },
  declined: {
    title: 'calendar_event_attendance.success.declined.title.string',
    message: 'calendar_event_attendance.success.declined.message.string',
  },
  tentative: {
    title: 'calendar_event_attendance.success.tentative.title.string',
    message: 'calendar_event_attendance.success.tentative.message.string',
  },
  delegated: {
    title: 'calendar_event_attendance.success.delegated.title.string',
    message: 'calendar_event_attendance.success.delegated.message.string',
  },
}

/**
 * Rights of the connected user (`rights`). Missing keys default to the most
 * restrictive value; non-object values are ignored.
 */
function normalizeRights(entity: {
  rights?: unknown
}): CalendarShareRights | undefined {
  const raw = entity.rights
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return undefined
  }
  return {
    ...defaultCalendarShareRights(),
    ...(raw as Partial<CalendarShareRights>),
  }
}

/** Copy of the entity without its raw `rights`, so an invalid value never leaks through a spread. */
function withoutRights<T extends { rights?: unknown }>(
  entity: T
): Omit<T, 'rights'> {
  const copy = { ...entity } as { rights?: unknown }
  delete copy.rights
  return copy as Omit<T, 'rights'>
}

/** Spread-friendly: leaves `rights` absent (not undefined) so it never overrides a merged value. */
function withRights(entity: { rights?: unknown }): {
  rights?: CalendarShareRights
} {
  const rights = normalizeRights(entity)
  return rights ? { rights } : {}
}

export function normalizeCalendar(calendar: Calendar): Calendar {
  const key = calendar.key ?? calendar.id ?? ''
  return {
    ...withoutRights(calendar),
    key,
    id: calendar.id ?? key,
    color: calendar.color || DEFAULT_CALENDAR_COLOR,
    description: calendar.description ?? null,
    timezone: calendar.timezone ?? 'UTC',
    is_default:
      calendar.is_default ??
      (calendar as Calendar & { default?: boolean }).default ??
      false,
    ctag: calendar.ctag ?? 0,
    share_token: calendar.share_token ?? null,
    public_url: calendar.public_url ?? null,
    ...withRights(calendar),
  }
}

function normalizeCalendarsResponse(
  response: ApiCalendarsResponse | CalendarsResponse | Calendar[]
): Calendar[] {
  if (Array.isArray(response)) {
    return response.map(normalizeCalendar)
  }

  if ('data' in response) {
    return response.data.calendars.map(normalizeCalendar)
  }

  return [
    ...response.personal,
    ...response.shared,
    ...response.subscriptions,
  ].map(normalizeCalendar)
}

/**
 * Normalizes GET /shared-calendars/users: the email comes as `mail` (or
 * `owner`) and users without one are dropped. The totals come from the
 * `X-Pagination` header, or from the body's `total_count`; they are left out
 * when neither is sent.
 */
export function normalizeSharedCalendarUsersResponse(
  response:
    | ApiDataResponse<ApiSharedCalendarUsersResponse>
    | ApiSharedCalendarUsersResponse,
  pagination?: ParsedPagination | null
): SharedCalendarUsersResponse {
  const data = unwrapApiData(response)
  const users = (data?.users ?? []).flatMap((user): SharedCalendarUser[] => {
    const owner = user.mail || user.owner
    return owner ? [{ owner, username: user.username || owner }] : []
  })
  if (pagination) {
    return {
      users,
      total_count: pagination.total,
      total_pages: pagination.totalPages,
    }
  }
  return typeof data?.total_count === 'number'
    ? { users, total_count: data.total_count }
    : { users }
}

/**
 * Normalizes GET /shared-calendars/{owner}; `owner` fills in calendars the
 * backend returns without their owner.
 */
export function normalizeSharedCalendarsResponse(
  response:
    | ApiDataResponse<SharedCalendarsResponse | SharedCalendar[]>
    | SharedCalendarsResponse
    | SharedCalendar[],
  owner?: string
): SharedCalendar[] {
  const data = unwrapApiData(response)
  const calendars = (Array.isArray(data) ? data : data?.calendars) ?? []
  return calendars.map(
    (calendar): SharedCalendar => ({
      ...normalizeCalendar(calendar),
      owner: calendar.owner || owner || '',
      name_owner: calendar.name_owner ?? null,
      subscribed: Boolean(calendar.subscribed),
    })
  )
}

function normalizeCalendarResponse(
  response: ApiCalendarResponse | Calendar
): Calendar {
  return normalizeCalendar('data' in response ? response.data : response)
}

export function normalizeCalendarEvent(event: CalendarEvent): CalendarEvent {
  const startDate = event.date_start
  const endDate = event.date_end
  const calendarId = event.calendar_id ?? event.calendar_key ?? null

  return {
    ...withoutRights(event),
    date_start: startDate,
    date_end: endDate,
    recurrence:
      event.recurrence ??
      (event as { recurrence_rule?: EventRecurrence }).recurrence_rule ??
      undefined,
    id: event.recurrence_id
      ? `${event.key ?? event.uid}-${event.recurrence_id}`
      : (event.key ?? event.id ?? event.uid ?? null),
    calendar_id: calendarId,
    calendar_key: event.calendar_key ?? event.calendar_id ?? undefined,
    ...withRights(event),
  }
}

function normalizeCalendarEventsResponse(
  response: ApiCalendarEventsResponse | CalendarEventsResponse | CalendarEvent[]
): CalendarEventsResponse {
  if (Array.isArray(response)) {
    return {
      events: response.map(normalizeCalendarEvent),
      total_count: response.length,
    }
  }

  if ('data' in response) {
    return {
      events: response.data.events.map(normalizeCalendarEvent),
      total_count: response.data.total_count,
    }
  }

  return {
    ...response,
    events: response.events.map(normalizeCalendarEvent),
  }
}

/** apiSlice is typed with empty endpoints; injected names are not on util.updateQueryData. */
type UpdateQueryDataFn = <T>(
  endpointName: string,
  arg: unknown,
  updateRecipe: (draft: T) => void
) => UnknownAction

const updateQueryData = apiSlice.util
  .updateQueryData as unknown as UpdateQueryDataFn

type SelectCachedArgsFn = (state: unknown, endpointName: string) => unknown[]

const selectCachedArgsForQuery = apiSlice.util
  .selectCachedArgsForQuery as unknown as SelectCachedArgsFn

type PatchUndo = { undo: () => void }

/**
 * Shows the new subscription state in every cached owner's calendar list right
 * away, so the dialog's button does not flip back while the list refetches.
 */
function patchSharedOwnerCalendars(
  dispatch: (action: UnknownAction) => unknown,
  getState: () => unknown,
  key: string,
  subscribed: boolean
): PatchUndo[] {
  const owners = selectCachedArgsForQuery(
    getState(),
    'getSharedCalendarsByOwner'
  ) as string[]
  return owners.map(
    (owner) =>
      dispatch(
        updateQueryData<SharedCalendar[]>(
          'getSharedCalendarsByOwner',
          owner,
          (draft) => {
            for (const calendar of draft) {
              if ((calendar.key ?? calendar.id) === key) {
                calendar.subscribed = subscribed
              }
            }
          }
        )
      ) as PatchUndo
  )
}

const injectedEndpoints = apiSlice.injectEndpoints({
  endpoints: (builder: EndpointBuilder<BaseQueryFn, string, 'api'>) => ({
    getCalendars: builder.query<Calendar[], void>({
      query: () => ({ url: 'calendars' }),
      transformResponse: (
        response: ApiCalendarsResponse | CalendarsResponse | Calendar[]
      ) => normalizeCalendarsResponse(response),
      providesTags: [CALENDARS_SLICE],
    }),
    getCalendarById: builder.query<Calendar | null, string>({
      query: (key) => calendarUrl(key),
      transformResponse: (response: ApiCalendarResponse | Calendar) =>
        normalizeCalendarResponse(response),
      providesTags: (result, error, key) => [
        { type: CALENDARS_SLICE, id: key },
      ],
    }),
    createCalendar: builder.mutation<Calendar, CalendarCreateBody>({
      query: (body) => ({
        url: 'calendars',
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiCalendarResponse | Calendar) =>
        normalizeCalendarResponse(response),
      invalidatesTags: [CALENDARS_SLICE],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await notifyCreateCalendar(dispatch, queryFulfilled)
      },
    }),
    updateCalendar: builder.mutation<
      Calendar,
      { key: string } & CalendarUpdateBody
    >({
      query: ({ key, ...body }) => ({
        url: calendarUrl(key),
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiCalendarResponse | Calendar) =>
        normalizeCalendarResponse(response),
      invalidatesTags: (result, error, { key }) => [
        { type: CALENDARS_SLICE, id: key },
        CALENDARS_SLICE,
      ],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await notifyUpdateCalendar(dispatch, queryFulfilled)
      },
    }),
    deleteCalendar: builder.mutation<void, string>({
      query: (key) => ({ url: calendarUrl(key), method: 'DELETE' }),
      transformResponse: () => undefined,
      invalidatesTags: [CALENDARS_SLICE],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await notifyDeleteCalendar(dispatch, queryFulfilled)
      },
    }),
    exportCalendar: builder.mutation<
      { job_id: string },
      { calendarKey: string }
    >({
      query: ({ calendarKey }) => exportCalendarQuery(calendarKey),
      transformResponse: (
        response: ContactJobEnqueueResponse | { job_id: string }
      ) => ({
        job_id: unwrapJobId(response),
      }),
    }),
    importCalendar: builder.mutation<
      { job_id: string },
      { calendarKey: string; file: File }
    >({
      query: ({ calendarKey, file }) => importCalendarQuery(calendarKey, file),
      transformResponse: (
        response: ContactJobEnqueueResponse | { job_id: string }
      ) => ({
        job_id: unwrapJobId(response),
      }),
    }),
    enableCalendarSubscription: builder.mutation<
      CalendarSubscription,
      { calendarKey: string }
    >({
      query: ({ calendarKey }) => enableCalendarSubscriptionQuery(calendarKey),
      transformResponse: (response: ApiDataResponse<CalendarSubscription>) =>
        unwrapApiData(response),
    }),
    revokeCalendarSubscription: builder.mutation<void, { calendarKey: string }>(
      {
        query: ({ calendarKey }) =>
          revokeCalendarSubscriptionQuery(calendarKey),
        transformResponse: () => undefined,
      }
    ),
    getReminders: builder.query<
      CalendarReminder[],
      { method: string; lookahead: number }
    >({
      query: remindersQuery,
      transformResponse: extractReminders,
      providesTags: [CALENDAR_REMINDERS_SLICE],
    }),
    getCalendarShare: builder.query<CalendarShareData, { calendarKey: string }>(
      {
        query: ({ calendarKey }) => ({
          url: calendarShareUrl(calendarKey),
          method: 'GET',
        }),
        transformResponse: (response: ApiDataResponse<unknown> | unknown) =>
          normalizeCalendarShareData(unwrapApiData(response)),
        providesTags: (_result, _error, { calendarKey }) => [
          { type: CALENDAR_SHARE_SLICE, id: calendarKey },
        ],
      }
    ),

    setCalendarShare: builder.mutation<
      CalendarShareData,
      { calendarKey: string; users: CalendarShareUser[] }
    >({
      query: setCalendarShareQuery,
      transformResponse: (response: ApiDataResponse<unknown> | unknown) =>
        normalizeCalendarShareData(unwrapApiData(response)),
      invalidatesTags: (_result, _error, { calendarKey }) => [
        { type: CALENDAR_SHARE_SLICE, id: calendarKey },
        CALENDAR_SHARE_SLICE,
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await notifyShareCalendar(dispatch, queryFulfilled)
      },
    }),

    getSharedCalendarUsers: builder.query<
      SharedCalendarUsersResponse,
      SharedCalendarUsersQueryArg
    >({
      query: getSharedCalendarUsersQuery,
      transformResponse: (
        response:
          | ApiDataResponse<ApiSharedCalendarUsersResponse>
          | ApiSharedCalendarUsersResponse,
        meta
      ) =>
        normalizeSharedCalendarUsersResponse(
          response,
          parseXPaginationFromMeta(meta)
        ),
      providesTags: [SHARED_CALENDAR_USERS_TAG],
    }),
    getSharedCalendarsByOwner: builder.query<SharedCalendar[], string>({
      query: getSharedCalendarsByOwnerQuery,
      transformResponse: (
        response:
          | ApiDataResponse<SharedCalendarsResponse | SharedCalendar[]>
          | SharedCalendarsResponse
          | SharedCalendar[],
        _meta,
        owner
      ) => normalizeSharedCalendarsResponse(response, owner),
      providesTags: [SHARED_OWNER_CALENDARS_TAG],
    }),
    updateSharedCalendarSubscription: builder.mutation<
      void,
      SharedCalendarSubscriptionArg
    >({
      query: updateSharedCalendarSubscriptionQuery,
      transformResponse: () => undefined,
      // Only the owners' calendar lists show the subscription state; the
      // paginated list of users does not change.
      invalidatesTags: [
        CALENDARS_SLICE,
        SHARED_OWNER_CALENDARS_TAG,
        CALENDAR_EVENTS_SLICE,
      ],
      async onQueryStarted(
        { key, subscribe },
        { dispatch, getState, queryFulfilled }
      ) {
        const patches = patchSharedOwnerCalendars(
          dispatch,
          getState,
          key,
          subscribe
        )
        queryFulfilled.catch(() => patches.forEach((patch) => patch.undo()))
        const notify = subscribe
          ? notifySubscribeSharedCalendar
          : notifyUnsubscribeSharedCalendar
        await notify(dispatch, queryFulfilled)
      },
    }),
    createExternalCalendar: builder.mutation<
      Calendar,
      ExternalCalendarCreateBody
    >({
      query: (body) => ({
        url: 'external-calendars',
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiCalendarResponse | Calendar) =>
        normalizeCalendarResponse(response),
      invalidatesTags: [CALENDARS_SLICE],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await notifyCreateExternalCalendar(dispatch, queryFulfilled)
      },
    }),
    getExternalCalendar: builder.query<Calendar, string>({
      query: (key) => ({
        url: externalCalendarUrl(key),
        method: 'GET',
      }),
      transformResponse: (response: ApiCalendarResponse | Calendar) =>
        normalizeCalendarResponse(response),
      providesTags: (_, __, key) => [{ type: CALENDARS_SLICE, id: key }],
    }),
    updateExternalCalendar: builder.mutation<
      Calendar,
      { key: string; body: ExternalCalendarUpdateBody }
    >({
      query: ({ key, body }) => ({
        url: externalCalendarUrl(key),
        method: 'PUT',
        body,
      }),
      transformResponse: (response: ApiCalendarResponse | Calendar) =>
        normalizeCalendarResponse(response),
      invalidatesTags: (_, __, { key }) => [
        { type: CALENDARS_SLICE, id: key },
        CALENDARS_SLICE,
      ],
    }),
    deleteExternalCalendar: builder.mutation<void, string>({
      query: (key) => ({
        url: externalCalendarUrl(key),
        method: 'DELETE',
      }),
      transformResponse: () => undefined,
      invalidatesTags: [CALENDARS_SLICE],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await notifyDeleteExternalCalendar(dispatch, queryFulfilled)
      },
    }),
    triggerSync: builder.mutation<CalendarSyncResult, string>({
      query: (key) => ({
        url: externalCalendarSyncUrl(key),
        method: 'POST',
      }),
      transformResponse: (response: ApiDataResponse<CalendarSyncResult>) =>
        unwrapApiData(response),
      invalidatesTags: (_, __, key) => [
        { type: CALENDARS_SLICE, id: key },
        { type: CALENDAR_SYNC_SLICE, id: key },
        CALENDAR_EVENTS_SLICE,
      ],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await notifyTriggerSync(dispatch, queryFulfilled)
      },
    }),
    getSyncStatus: builder.query<CalendarSyncStatus, string>({
      query: (key) => ({
        url: externalCalendarSyncUrl(key),
        method: 'GET',
      }),
      transformResponse: (
        response: ApiDataResponse<CalendarSyncStatus> | CalendarSyncStatus
      ) => unwrapApiData(response),
      providesTags: (_, __, key) => [{ type: CALENDAR_SYNC_SLICE, id: key }],
    }),

    // Calendar Events endpoints
    getCalendarEventById: builder.query<CalendarEvent, { eventKey: string }>({
      query: ({ eventKey }) => eventUrl(eventKey),
      transformResponse: (response: ApiCalendarEventResponse | CalendarEvent) =>
        normalizeCalendarEvent('data' in response ? response.data : response),
      providesTags: (result, error, { eventKey }) => [
        { type: CALENDAR_EVENTS_SLICE, id: eventKey },
      ],
    }),
    createCalendarEvent: builder.mutation<
      CalendarEvent,
      { calendarKey: string; body: CalendarEventCreateBody }
    >({
      query: ({ calendarKey, body }) => ({
        url: calendarEventsUrl(calendarKey),
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiCalendarEventResponse | CalendarEvent) =>
        normalizeCalendarEvent('data' in response ? response.data : response),
      invalidatesTags: [CALENDAR_EVENTS_SLICE],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await notifySaveNewCalendarEvent(dispatch, queryFulfilled)
      },
    }),
    updateCalendarEvent: builder.mutation<
      CalendarEvent,
      {
        eventKey: string
        body: CalendarEventUpdateBody
        silentSuccess?: boolean
      }
    >({
      query: ({ eventKey, body }) => ({
        url: eventUrl(eventKey),
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiCalendarEventResponse | CalendarEvent) =>
        normalizeCalendarEvent('data' in response ? response.data : response),
      invalidatesTags: (result, error, arg) =>
        arg.silentSuccess ? [] : [CALENDAR_EVENTS_SLICE],
      async onQueryStarted(arg, { dispatch, queryFulfilled, getState }) {
        if (arg.silentSuccess) {
          try {
            const { data: updatedEvent } = await queryFulfilled
            // Drag/resize skips tag invalidation (no toast/refetch flicker);
            // patch cached time-range queries so view switches keep the new dates.
            dispatch(
              updateQueryData<CalendarEvent>(
                'getCalendarEventById',
                { eventKey: arg.eventKey },
                () => updatedEvent
              )
            )
            patchEventInCachedTimeRangeQueries(
              dispatch,
              getState,
              arg.eventKey,
              updatedEvent
            )
            // The patch only reaches ranges that already held the event: an
            // event moved into another cached range (or out of one) needs a
            // refetch there. The shown range keeps its data while refetching.
            dispatch(apiSlice.util.invalidateTags([CALENDAR_EVENTS_SLICE]))
          } catch {
            await notifyUpdateCalendarEvent(dispatch, queryFulfilled)
          }
          return
        }
        if (arg.body.calendar_key) {
          await notifyMoveCalendarEvent(dispatch, queryFulfilled)
          return
        }
        await notifySaveCalendarEvent(dispatch, queryFulfilled)
      },
    }),
    deleteCalendarEvent: builder.mutation<
      void,
      | string
      | {
          eventKey: string
          recurrence_id?: string
          recurrence_range?: 'ONE' | 'THISANDFUTURE' | 'ALL'
        }
    >({
      query: (arg) => {
        const eventKey = typeof arg === 'string' ? arg : arg.eventKey
        const recurrence_id =
          typeof arg === 'string' ? undefined : arg.recurrence_id
        const recurrence_range =
          typeof arg === 'string' ? undefined : arg.recurrence_range
        return {
          url: eventUrl(eventKey),
          method: 'DELETE',
          params: {
            ...(recurrence_id ? { recurrence_id } : {}),
            ...(recurrence_range ? { recurrence_range } : {}),
          },
        }
      },
      transformResponse: () => undefined,
      invalidatesTags: [CALENDAR_EVENTS_SLICE],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await notifyDeleteCalendarEvent(dispatch, queryFulfilled)
      },
    }),
    postEventAttendance: builder.mutation<
      CalendarEvent,
      {
        eventKey: string
        status: AttendanceStatus
        /** SEQUENCE of the revision shown to the user (required by the server). */
        sequence: number
        recurrence_id?: string
        /** Book the invited resources even if already booked, when they allow it. */
        force?: boolean
      }
    >({
      query: ({ eventKey, status, sequence, recurrence_id, force }) => ({
        url: `${eventUrl(eventKey)}/attendance`,
        method: 'POST',
        body: {
          status,
          sequence,
          ...(recurrence_id ? { recurrence_id } : {}),
          ...(force ? { force: true } : {}),
        },
      }),
      transformResponse: (response: ApiCalendarEventResponse | CalendarEvent) =>
        normalizeCalendarEvent('data' in response ? response.data : response),
      invalidatesTags: [],
      async onQueryStarted(
        { eventKey, status },
        { dispatch, queryFulfilled, getState }
      ) {
        const keys = attendanceSuccessKeys[status]
        try {
          const { data: updatedEvent } = await queryFulfilled

          dispatch(
            updateQueryData<CalendarEvent>(
              'getCalendarEventById',
              { eventKey },
              () => updatedEvent
            )
          )
          patchEventInCachedTimeRangeQueries(
            dispatch,
            getState,
            eventKey,
            updatedEvent
          )

          dispatch(
            addNotification({
              type: 'success',
              title: keys.title,
              message: keys.message,
              duration: 3000,
            })
          )
        } catch (rejection) {
          if (isEventRevisionObsolete(rejection)) {
            // The organizer changed the event: reload it so the user answers the new slot.
            dispatch(
              apiSlice.util.invalidateTags([
                { type: CALENDAR_EVENTS_SLICE, id: eventKey },
                CALENDAR_EVENTS_SLICE,
              ])
            )
            dispatch(
              addNotification({
                type: 'info',
                title: 'calendar_event_attendance.obsolete.title.string',
                message: 'calendar_event_attendance.obsolete.message.string',
                duration: 6000,
              })
            )
            return
          }
          // Accepting books the invited resources: the conflicts are shown
          // by the answer's caller (useEventAttendance), not by a toast.
          if (parseResourceBookingError(rejection)) return
          dispatch(
            addNotification({
              type: 'error',
              title: 'calendar_event_attendance.error.title.string',
              message: 'calendar_event_attendance.error.message.string',
              duration: 5000,
            })
          )
        }
      },
    }),
    getEvents: builder.query<
      CalendarEvent[],
      { startDate: string; endDate: string }
    >({
      query: ({ startDate, endDate }) => ({
        url: 'events',
        method: 'GET',
        params: {
          start_date_time: startDate,
          end_date_time: endDate,
        },
      }),
      transformResponse: (
        response:
          | ApiCalendarEventsResponse
          | CalendarEventsResponse
          | CalendarEvent[]
      ) => {
        const { events } = normalizeCalendarEventsResponse(response)
        return events
      },
      providesTags: [CALENDAR_EVENTS_SLICE],
    }),
    // Get events from multiple calendars within a date range
    // Fetches each calendar separately and asynchronously
    getEventsInTimeRange: builder.query<
      CalendarEvent[],
      {
        calendarIds: string[]
        startDate: string // ISO date string
        endDate: string // ISO date string
      }
    >({
      queryFn: async (
        { calendarIds, startDate, endDate },
        api,
        _options,
        baseQuery
      ) => {
        const { signal } = api
        const allEvents: CalendarEvent[] = []
        for (const calendarId of calendarIds) {
          if (signal.aborted) break

          try {
            const result = await baseQuery({
              url: calendarEventsUrl(calendarId),
              method: 'GET',
              params: {
                start_date_time: startDate,
                end_date_time: endDate,
              },
              signal,
            })

            if (result.error) {
              console.warn(
                `[Calendar] Failed to fetch events for ${calendarId}:`,
                result.error
              )
              continue
            }

            const { events } = normalizeCalendarEventsResponse(
              result.data as
                | ApiCalendarEventsResponse
                | CalendarEventsResponse
                | CalendarEvent[]
            )

            allEvents.push(
              ...events.map((event) => ({
                ...event,
                calendar_id: event.calendar_id ?? calendarId,
              }))
            )
          } catch (e) {
            console.warn(
              `[Calendar] Exception fetching events for ${calendarId}:`,
              e
            )
          }
        }

        return { data: allEvents }
      },
      providesTags: (result, error, { calendarIds }) => [
        CALENDAR_EVENTS_SLICE,
        ...calendarIds.map((id) => ({ type: CALENDAR_EVENTS_SLICE, id })),
      ],
    }),
    searchEvents: builder.query<
      CalendarEvent[],
      { calendarIds: string[]; search: string }
    >({
      queryFn: async ({ calendarIds, search }, api, _options, baseQuery) => {
        if (search.length < 2 || calendarIds.length === 0) {
          return { data: [] }
        }

        const { signal } = api
        const allEvents: CalendarEvent[] = []
        for (const calendarId of calendarIds) {
          if (signal.aborted) break

          try {
            const result = await baseQuery({
              url: calendarEventsUrl(calendarId),
              method: 'GET',
              params: { search },
              signal,
            })

            if (result.error) {
              console.warn(
                `[Calendar] Failed to search events for ${calendarId}:`,
                result.error
              )
              continue
            }

            const { events } = normalizeCalendarEventsResponse(
              result.data as
                | ApiCalendarEventsResponse
                | CalendarEventsResponse
                | CalendarEvent[]
            )

            allEvents.push(
              ...events.map((event) => ({
                ...event,
                calendar_id: event.calendar_id ?? calendarId,
              }))
            )
          } catch (e) {
            console.warn(
              `[Calendar] Exception searching events for ${calendarId}:`,
              e
            )
          }
        }

        return { data: allEvents }
      },
      providesTags: [CALENDAR_EVENTS_SLICE],
    }),
    getFreeBusy: builder.query<
      FreeBusyApiResponse,
      FreeBusyRequest | typeof skipToken
    >({
      query: (arg) => {
        if (arg === skipToken) {
          return skipToken
        }
        return {
          url: 'freebusy',
          method: 'POST',
          body: {
            target_uids: arg.target_uids,
            start: arg.start,
            end: arg.end,
          },
        }
      },
    }),
    searchCalendarResources: builder.query<
      CalendarResource[],
      CalendarResourcesQueryArg
    >({
      query: ({ search, page = 1, page_size = 20 }) => {
        const trimmedSearch = search?.trim()
        return {
          url: 'shared-addressbooks/resources',
          params: {
            page,
            page_size,
            ...(trimmedSearch ? { search: trimmedSearch } : {}),
          },
        }
      },
      transformResponse: (
        response:
          | ApiDataResponse<ApiCalendarResourcesResponse>
          | ApiCalendarResourcesResponse
      ) =>
        (unwrapApiData(response)?.resources ?? []).filter((resource) =>
          Boolean(resource.email)
        ),
    }),
    getFolderPreferences: builder.query<FolderPreferences, void>({
      query: () => ({ url: FOLDER_PREFERENCES_URL }),
      transformResponse: (
        response: ApiDataResponse<FolderPreferences> | FolderPreferences
      ) => unwrapApiData(response) ?? {},
      providesTags: [FOLDER_PREFERENCES_SLICE],
    }),
    updateFolderPreferences: builder.mutation<unknown, FolderPreferences>({
      query: (body) => ({
        url: FOLDER_PREFERENCES_URL,
        method: 'PATCH',
        body,
      }),
      // GET /events only returns events of displayed calendars: refetch them
      // so a calendar shown again gets its events back.
      invalidatesTags: (_result, error) =>
        error ? [] : [CALENDAR_EVENTS_SLICE],
      // Optimistic: the checkbox reacts at once, rolled back if the PATCH fails.
      // The rollback restores only this PATCH's calendars: undoing the whole
      // cache change would also revert other toggles saved in the meantime.
      async onQueryStarted(body, { dispatch, queryFulfilled }) {
        let snapshots: FolderPreferenceSnapshot[] = []
        dispatch(
          updateQueryData<FolderPreferences>(
            'getFolderPreferences',
            undefined,
            (draft) => {
              snapshots = mergeFolderPreferences(draft, body)
            }
          )
        )
        try {
          await queryFulfilled
        } catch {
          dispatch(
            updateQueryData<FolderPreferences>(
              'getFolderPreferences',
              undefined,
              (draft) => restoreFolderPreferences(draft, snapshots)
            )
          )
          dispatch(
            addNotification({
              type: 'error',
              title: 'calendar_visibility.error.title.string',
              message: 'calendar_visibility.error.message.string',
              duration: 5000,
            })
          )
        }
      },
    }),
  }),
  overrideExisting: false,
})

export const {
  useGetCalendarsQuery,
  useGetCalendarByIdQuery,
  useUpdateCalendarMutation,
  useCreateCalendarMutation,
  useGetCalendarEventByIdQuery,
  useCreateCalendarEventMutation,
  useUpdateCalendarEventMutation,
  useDeleteCalendarEventMutation,
  usePostEventAttendanceMutation,
  useDeleteCalendarMutation,
  useExportCalendarMutation,
  useImportCalendarMutation,
  useEnableCalendarSubscriptionMutation,
  useRevokeCalendarSubscriptionMutation,
  useGetRemindersQuery,
  useGetCalendarShareQuery,
  useLazyGetCalendarShareQuery,
  useSetCalendarShareMutation,
  useGetSharedCalendarUsersQuery,
  useGetSharedCalendarsByOwnerQuery,
  useUpdateSharedCalendarSubscriptionMutation,
  useGetEventsQuery,
  useGetEventsInTimeRangeQuery,
  useSearchEventsQuery,
  useGetFolderPreferencesQuery,
  useUpdateFolderPreferencesMutation,
  useGetFreeBusyQuery,
  useSearchCalendarResourcesQuery,
  useCreateExternalCalendarMutation,
  useGetExternalCalendarQuery,
  useUpdateExternalCalendarMutation,
  useDeleteExternalCalendarMutation,
  useTriggerSyncMutation,
  useGetSyncStatusQuery,
} = injectedEndpoints

export const calendarsApiEndpoints = injectedEndpoints

export { setCalendarShareQuery }
