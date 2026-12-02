import {
  DEFAULT_POST_LOGIN_PATH,
  getFirstModulePath,
} from '@/features/auth/first-module-path'
import { useLazyGetUserPreferencesQuery } from '@/features/user-settings/store/user-preferences-api'
import React from 'react'

/**
 * Returns a function resolving the route to open once the session is stored:
 * the default view of the user's settings, or the inbox when the preferences
 * cannot be loaded.
 */
export function usePostLoginPath(): () => Promise<string> {
  const [getUserPreferences] = useLazyGetUserPreferencesQuery()

  return React.useCallback(async () => {
    try {
      const preferences = await getUserPreferences().unwrap()
      return getFirstModulePath(
        preferences?.data?.USER_GENERAL?.SOGO_U_FIRST_MODULE
      )
    } catch {
      return DEFAULT_POST_LOGIN_PATH
    }
  }, [getUserPreferences])
}
