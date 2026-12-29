import { logout } from '@/features/auth/components/store/auth.slice'
import { waitForLogoutWipe } from '@/features/offline/auth/logout-wipe'
import {
  redirectAfterLogout,
  SESSION_EXPIRED_REASON,
} from '@/features/offline/auth/redirect-after-logout'
import { clearEnvCache, fetchEnvVars } from '@/lib/env-service'
import type { RootState } from '@/lib/redux/store'
import type { BaseQueryFn } from '@reduxjs/toolkit/query'
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { pickAuthToken } from './auth-token'
import { withApiFetchSemaphore } from './fetch-semaphore'
import {
  CHANGE_PASSWORD_ENDPOINT,
  isPasswordJustChanged,
  runPasswordChange,
  waitForPasswordChange,
} from './password-change-guard'
import { shouldEndSession } from './session-expired'

export const ADDRESS_BOOKS_SETTINGS_SLICE = 'address_books_settings'
export const GENERAL_SETTINGS_SLICE = 'general_settings'
export const MAIL_FILTERS_SETTINGS_SLICE = 'mail_filters_settings'
export const MAIL_GENERAL_SETTINGS_SLICE = 'mail_general_settings'
export const MAIL_NOTIFICATIONS_SETTINGS_SLICE = 'mail_notifications_settings'
export const MAIL_VACATION_SETTINGS_SLICE = 'mail_vacation_settings'
export const MAIL_FORWARD_SETTINGS_SLICE = 'mail_forward_settings'
export const EXTERNAL_ACCOUNTS_SLICE = 'external_accounts'
export const ADDRESS_BOOKS_SLICE = 'address_books'
export const ADDRESS_BOOK_SHARE_SLICE = 'address_book_share'
export const SHARED_ADDRESS_BOOKS_SLICE = 'shared_address_books'
export const VCARD_SLICE = 'vcard'
export const MAIL_FOLDERS_SLICE = 'mail/folders'
export const FOLDER_MESSAGES_SLICE = 'folder/messages'
export const SEARCH_MAILS_SLICE = 'search/mails'
export const PREFERENCES_SLICE = 'preferences'
export const PROFILE_SLICE = 'profile'
export const MAIL_SLICE = 'mail'
export const MAILS_FOLDERS_SLICE = 'mails/folders'
export const CALENDARS_SLICE = 'calendars'
export const CALENDAR_EVENTS_SLICE = 'calendar_events'
export const CALENDAR_SYNC_SLICE = 'calendar_sync'
export const CALENDAR_SHARE_SLICE = 'calendar_share'
export const FOLDER_PREFERENCES_SLICE = 'preferences/folders'
export const SHARED_CALENDARS_SLICE = 'shared_calendars'
export const TASKS_SLICE = 'tasks'
export const ADMIN_CONFIG_SLICE = 'adminConfig'
export const ADMIN_CONFIG_DOMAIN_SLICE = 'adminConfig/domain'
export const ADMIN_CONFIG_RULES_SLICE = 'adminConfig/rules'
export const ADMIN_V1_CONFIG_SYSTEM_SLICE = '/admin/v1/config/system'
export const ADMIN_V1_CONFIG_DOMAINS_SLICE = '/admin/v1/config/domains'
export const ADMIN_V1_CONFIG_RULES_SLICE = '/admin/v1/config/rules'
export const ADMIN_V1_CONFIG_DYNAMIC_FORM_SLICE =
  '/admin/v1/config/dynamic-form'
export const ADMIN_V1_CONFIG_DOMAIN_DEFAULT_SLICE =
  '/admin/v1/config/domain-default'
export const ADMIN_V1_CONFIG_DOMAINS_ALT_SLICE = 'admin/v1/config/domains'
export const SYSTEM_SLICE = 'system'
export const AUTH_MODE_SLICE = 'auth/mode'
export const MAILBOXES_SLICE = 'mailboxes'
export const FOLDER_SHARE_SLICE = 'folder/share'
export const CONTACTS_AUTOCOMPLETE_SLICE = 'contacts_autocomplete'
export const GAB_AUTOCOMPLETE_SLICE = 'contacts_gab_autocomplete'
export const JOBS_SLICE = 'jobs'
export const CALENDAR_REMINDERS_SLICE = 'calendar_reminders'
export const ADMIN_SESSIONS_SLICE = 'admin_sessions'
export const MFA_SLICE = 'mfa'

// ---------------------------------------------------------------------------
// Tag types array
// ---------------------------------------------------------------------------
const tagTypes = [
  ADDRESS_BOOKS_SETTINGS_SLICE,
  GENERAL_SETTINGS_SLICE,
  MAIL_FILTERS_SETTINGS_SLICE,
  MAIL_GENERAL_SETTINGS_SLICE,
  MAIL_NOTIFICATIONS_SETTINGS_SLICE,
  MAIL_VACATION_SETTINGS_SLICE,
  MAIL_FORWARD_SETTINGS_SLICE,
  EXTERNAL_ACCOUNTS_SLICE,
  ADDRESS_BOOKS_SLICE,
  ADDRESS_BOOK_SHARE_SLICE,
  SHARED_ADDRESS_BOOKS_SLICE,
  VCARD_SLICE,
  MAIL_FOLDERS_SLICE,
  FOLDER_MESSAGES_SLICE,
  SEARCH_MAILS_SLICE,
  PREFERENCES_SLICE,
  PROFILE_SLICE,
  MAIL_SLICE,
  MAILS_FOLDERS_SLICE,
  CALENDARS_SLICE,
  CALENDAR_EVENTS_SLICE,
  CALENDAR_SYNC_SLICE,
  CALENDAR_SHARE_SLICE,
  FOLDER_PREFERENCES_SLICE,
  SHARED_CALENDARS_SLICE,
  TASKS_SLICE,
  ADMIN_CONFIG_SLICE,
  ADMIN_CONFIG_DOMAIN_SLICE,
  ADMIN_CONFIG_RULES_SLICE,
  ADMIN_V1_CONFIG_SYSTEM_SLICE,
  ADMIN_V1_CONFIG_DOMAINS_SLICE,
  ADMIN_V1_CONFIG_RULES_SLICE,
  ADMIN_V1_CONFIG_DYNAMIC_FORM_SLICE,
  ADMIN_V1_CONFIG_DOMAIN_DEFAULT_SLICE,
  ADMIN_V1_CONFIG_DOMAINS_ALT_SLICE,
  SYSTEM_SLICE,
  AUTH_MODE_SLICE,
  MAILBOXES_SLICE,
  FOLDER_SHARE_SLICE,
  CONTACTS_AUTOCOMPLETE_SLICE,
  GAB_AUTOCOMPLETE_SLICE,
  JOBS_SLICE,
  CALENDAR_REMINDERS_SLICE,
  ADMIN_SESSIONS_SLICE,
  MFA_SLICE,
] as const

// Cache the base URL to avoid fetching env vars on every API call
let cachedBaseUrl: string | undefined

const ENV_RESOLVE_MS = 6000

/** Release semaphore slots when the back never responds (dev mono-worker / IMAP hang). */
export const API_FETCH_TIMEOUT_MS = 20_000

/** Send and upload carry whole messages/files: 20 s would report a false failure. */
export const API_LONG_FETCH_TIMEOUT_MS = 120_000

let sessionRedirectStarted = false
/** Token whose 401 started the redirect; a new token means a new session. */
let sessionEndedToken: string | null = null

function navigateToLogin(href: string) {
  if (typeof window === 'undefined') return
  const locale = window.location.pathname.split('/')[1] || 'en'
  window.location.assign(`/${locale}${href}`)
}

function errorStatus(result: unknown): unknown {
  return result && typeof result === 'object' && 'error' in result
    ? (result.error as { status?: unknown } | undefined)?.status
    : undefined
}

const dynamicBaseQuery: BaseQueryFn = async (args, api, extraOptions) => {
  const requestToken =
    (api?.getState?.() as RootState | undefined)?.auth?.token ?? null
  // Logged in again in the same page: later 401s must end this session too.
  if (
    sessionRedirectStarted &&
    requestToken &&
    requestToken !== sessionEndedToken
  ) {
    sessionRedirectStarted = false
    sessionEndedToken = null
  }

  if (!cachedBaseUrl) {
    try {
      const envVars = await Promise.race([
        fetchEnvVars(),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error('fetchEnvVars timeout')),
            ENV_RESOLVE_MS
          )
        ),
      ])
      cachedBaseUrl =
        envVars.REACT_APP_API_BASE_URL?.trim() ||
        (process.env.NODE_ENV === 'production' ? undefined : '/fakeApi')

      if (!cachedBaseUrl) {
        throw new Error('REACT_APP_API_BASE_URL is not configured')
      }

      if (process.env.NODE_ENV === 'development') {
        console.log('🌐 API Base URL initialized:', cachedBaseUrl)
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'production') {
        throw error
      }

      console.warn('⚠️ Could not resolve API base URL, using /fakeApi', error)
      cachedBaseUrl = '/fakeApi'
      clearEnvCache()
    }
  }

  const baseQuery = fetchBaseQuery({
    baseUrl: cachedBaseUrl,
    timeout: API_FETCH_TIMEOUT_MS,
    prepareHeaders: (headers, { getState, endpoint }) => {
      const state = getState() as RootState
      const token = pickAuthToken(state.auth, endpoint)

      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }

      // Don't force Content-Type - let RTK Query handle it automatically
      // This allows proper handling of multipart/form-data for file uploads
      return headers
    },
  })

  const send = () =>
    withApiFetchSemaphore(async () => baseQuery(args, api, extraOptions))

  let result: Awaited<ReturnType<typeof send>>
  if (api.endpoint === CHANGE_PASSWORD_ENDPOINT) {
    result = await runPasswordChange(send)
  } else {
    await waitForPasswordChange()
    result = await send()
    if (shouldEndSession(api.endpoint, errorStatus(result))) {
      // May be a request handled with the old password: a 401 is answered
      // before anything is done, so it is safe to send it again
      await waitForPasswordChange()
      if (isPasswordJustChanged()) result = await send()
    }
  }

  const status = errorStatus(result)

  // A late 401 for a request sent with a previous session's token must not
  // end the session opened since.
  const currentToken =
    (api?.getState?.() as RootState | undefined)?.auth?.token ?? null
  if (
    !sessionRedirectStarted &&
    requestToken === currentToken &&
    shouldEndSession(api.endpoint, status)
  ) {
    sessionRedirectStarted = true
    sessionEndedToken = requestToken
    api.dispatch(logout())
    // Full-page navigation: let the logout listener finish wiping offline data first.
    void waitForLogoutWipe().finally(() =>
      redirectAfterLogout(navigateToLogin, SESSION_EXPIRED_REASON)
    )
  }

  return result
}

export const apiSlice = createApi({
  reducerPath: 'api',
  tagTypes,
  baseQuery: dynamicBaseQuery,
  endpoints: () => ({}),
})
