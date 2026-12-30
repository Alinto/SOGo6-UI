'use client'

import { useGetUserPreferencesQuery } from '@/features/user-settings/store/user-preferences-api'
import { useMemo } from 'react'
import {
  buildLabelQueryNames,
  type LabelQueryNames,
} from '../utils/label-query-names'
import { useMailTagDisplayName } from './use-mail-tag-display-name'

/**
 * Names of the mail labels in the search bar: `label:Work` (translated)
 * rather than `label:$label2`, read back to the keyword on submit. Built from
 * the user's mail categories (preferences).
 */
export function useMailLabelQueryNames(): LabelQueryNames {
  const displayName = useMailTagDisplayName()
  const { data } = useGetUserPreferencesQuery()
  const categories = useMemo(
    () => data?.data.USER_MAIL_CATEGORY_SETTINGS?.SOGO_U_MAIL_CATEGORIES ?? [],
    [data]
  )
  return useMemo(
    () => buildLabelQueryNames(categories, displayName),
    [categories, displayName]
  )
}
