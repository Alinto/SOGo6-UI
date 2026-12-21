'use client'

import { useTranslations } from 'next-intl'
import { useCallback, useMemo } from 'react'
import type { CalendarTag } from '../calendars-types'

/**
 * Display name of a calendar label: built-in labels are stored under an
 * untranslated key (`CAL_MEETING`) and translated through static keys, also
 * when the label is no longer in the preferences (unknown, but still a
 * built-in key: removed by the user, or set by another user on a shared
 * calendar). Any other name is shown as is.
 */
export function useCalendarLabelDisplayName() {
  const t = useTranslations('US_CALENDARS')
  const builtInNames = useMemo<Record<string, string>>(
    () => ({
      CAL_CUSTOMER: t('labels.CAL_CUSTOMER'),
      CAL_CALLS: t('labels.CAL_CALLS'),
      CAL_FAVORITES: t('labels.CAL_FAVORITES'),
      CAL_MEETING: t('labels.CAL_MEETING'),
      CAL_IDEAS: t('labels.CAL_IDEAS'),
      CAL_MISCELLANEOUS: t('labels.CAL_MISCELLANEOUS'),
      CAL_BIRTHDAY: t('labels.CAL_BIRTHDAY'),
      CAL_ANNIVERSARY: t('labels.CAL_ANNIVERSARY'),
      CAL_VACATION: t('labels.CAL_VACATION'),
      CAL_TRAVEL: t('labels.CAL_TRAVEL'),
      CAL_PROJECTS: t('labels.CAL_PROJECTS'),
      CAL_SUPPLIERS: t('labels.CAL_SUPPLIERS'),
      CAL_GIFTS: t('labels.CAL_GIFTS'),
      CAL_CLIENTS: t('labels.CAL_CLIENTS'),
      CAL_ISSUES: t('labels.CAL_ISSUES'),
      CAL_BUSINESS: t('labels.CAL_BUSINESS'),
      CAL_HOLIDAYS: t('labels.CAL_HOLIDAYS'),
      CAL_PERSONAL: t('labels.CAL_PERSONAL'),
      CAL_STATUS: t('labels.CAL_STATUS'),
      CAL_COMPETITION: t('labels.CAL_COMPETITION'),
      CAL_FOLLOW_UP: t('labels.CAL_FOLLOW_UP'),
      CAL_PUBLIC_HOLIDAY: t('labels.CAL_PUBLIC_HOLIDAY'),
    }),
    [t]
  )
  return useCallback(
    (label: Pick<CalendarTag, 'name'>) =>
      (Object.hasOwn(builtInNames, label.name)
        ? builtInNames[label.name]
        : undefined) || label.name,
    [builtInNames]
  )
}
