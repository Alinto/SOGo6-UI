'use client'

import {
  normalizeLabels,
  type PreferenceLabel,
} from '@/components/labels/label-utils'
import { useGetUserPreferencesQuery } from '@/features/user-settings/store/user-preferences-api'
import { useMemo } from 'react'

/**
 * Contact labels of the user, as defined in the preferences
 * (`USER_CONTACT_CATEGORY.SOGO_U_CONTACT_CATEGORIES`): the choices of the
 * contact form and of the filter, and the colors of the labels of a contact.
 */
export function useContactLabelOptions() {
  const { data: preferences, isFetching } = useGetUserPreferencesQuery()

  const labels = useMemo<PreferenceLabel[]>(
    () =>
      normalizeLabels(
        preferences?.data.USER_CONTACT_CATEGORY?.SOGO_U_CONTACT_CATEGORIES ?? []
      ),
    [preferences]
  )

  // The preferences are loaded: `labels` is the user's real list, empty or not.
  return { labels, isFetching, isLoaded: preferences !== undefined }
}
