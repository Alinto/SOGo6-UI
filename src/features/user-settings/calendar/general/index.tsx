'use client'

import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import {
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesCalendarGeneralMutation,
} from '@/features/user-settings/store/user-preferences-api'
import type { UserCalendarGeneral } from '@/features/user-settings/store/user-preferences-api-types'
import { useTranslations } from 'next-intl'
import React, { useCallback } from 'react'
import {
  CALENDAR_GENERAL_SKELETON_SECTIONS,
  CalendarsGeneralSettingsForm,
} from './components/calendar-general-form'

const CalendarsGeneralSettings: React.FC = () => {
  const settingsT = useTranslations('US_USER_SETTINGS')
  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { data, error, isLoading } = useGetUserPreferencesQuery()
  const [updateCalendars] = useUpdateUserPreferencesCalendarGeneralMutation()

  const save = useCallback(
    (settings: UserCalendarGeneral) => updateCalendars(settings).unwrap(),
    [updateCalendars]
  )

  return (
    <SettingsBlock
      error={error}
      isLoading={isLoading}
      loadFailedMessage={settingsT('errors.load_failed.string')}
      skeleton={
        <SettingsSectionsSkeleton
          sections={CALENDAR_GENERAL_SKELETON_SECTIONS}
        />
      }
    >
      <CalendarsGeneralSettingsForm data={data?.data} update={save} />
    </SettingsBlock>
  )
}

export default CalendarsGeneralSettings
