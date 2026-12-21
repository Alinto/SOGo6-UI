'use client'

import { useGetUserPreferencesQuery } from '@/features/user-settings/store/user-preferences-api'
import { useMemo } from 'react'
import type { CalendarTag } from '../calendars-types'
import { normalizeCalendarLabels } from '../utils/calendar-labels'

type Options = {
  enabled?: boolean
}

/**
 * Calendar labels of the user, as defined in the preferences
 * (`USER_CALENDAR_CATEGORY.SOGO_U_CALENDAR_CATEGORIES`): the choices of the
 * event form and of the filter, and the colors of the labels of an event.
 */
export function useCalendarLabelOptions({ enabled = true }: Options = {}) {
  const { data: preferences, isFetching } = useGetUserPreferencesQuery(
    undefined,
    { skip: !enabled }
  )

  const labels = useMemo<CalendarTag[]>(
    () =>
      normalizeCalendarLabels(
        preferences?.data.USER_CALENDAR_CATEGORY?.SOGO_U_CALENDAR_CATEGORIES ??
          []
      ),
    [preferences]
  )

  // The preferences are loaded: `labels` is the user's real list, empty or not.
  return { labels, isFetching, isLoaded: preferences !== undefined }
}
