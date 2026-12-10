'use client'

import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import {
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesCalendarCategoryMutation,
} from '@/features/user-settings/store/user-preferences-api'
import type { UserCalendarCategory } from '@/features/user-settings/store/user-preferences-api-types'
import { useTranslations } from 'next-intl'
import React, { useCallback } from 'react'
import {
  CALENDAR_CATEGORIES_SKELETON_SECTIONS,
  CalendarsCategoriesSettingsForm,
} from './components/calendar-categories-form'

const CalendarsCategoriesSettings: React.FC = () => {
  const t = useTranslations('US_CALENDARS')
  const settingsT = useTranslations('US_USER_SETTINGS')
  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { data, error, isLoading } = useGetUserPreferencesQuery()
  const [updateCalendars] = useUpdateUserPreferencesCalendarCategoryMutation()

  const save = useCallback(
    (settings: UserCalendarCategory) => updateCalendars(settings).unwrap(),
    [updateCalendars]
  )

  return (
    <SettingsBlock
      description={t('labels.page.description.string')}
      error={error}
      isLoading={isLoading}
      loadFailedMessage={settingsT('errors.load_failed.string')}
      skeleton={
        <SettingsSectionsSkeleton
          sections={CALENDAR_CATEGORIES_SKELETON_SECTIONS}
        />
      }
    >
      <CalendarsCategoriesSettingsForm data={data?.data} update={save} />
    </SettingsBlock>
  )
}

export default CalendarsCategoriesSettings
