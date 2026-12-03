'use client'

import { useGetUserPreferencesQuery } from '@/features/user-settings/store/user-preferences-api'

/**
 * The user preference "Enable Notifications" (SOGO_U_BROWSER_NOTIF, general
 * settings), which turns new mail notifications on for all devices.
 */
export function useNewMailNotificationsEnabled(skip = false): boolean {
  const { enabled } = useGetUserPreferencesQuery(undefined, {
    skip,
    selectFromResult: ({ data }) => ({
      enabled: data?.data?.USER_GENERAL?.SOGO_U_BROWSER_NOTIF === true,
    }),
  })
  return enabled
}
