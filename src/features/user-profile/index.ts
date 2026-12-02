/**
 * User Profile feature module
 * Exports types, hooks, and API for the /profile endpoint
 */

// Types
export type {
  DomainUISettings,
  Identity,
  MailServerConfig,
  Mailbox,
  ProfileApiResponse,
  ProfileData,
  Signature,
  UserPreferences,
} from './profile-types'

// API
export { profileApi, useGetUserProfileQuery } from './store/profile-api'

// Hooks
export { useProfile } from './hooks/use-profile'
