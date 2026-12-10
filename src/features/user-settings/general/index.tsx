'use client'

import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import {
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesGeneralMutation,
} from '@/features/user-settings/store/user-preferences-api'
import type { UserGeneral } from '@/features/user-settings/store/user-preferences-api-types'
import { useSwitchLocale } from '@/lib/i18n/use-switch-locale'
import { useTranslations } from 'next-intl'
import React, { useCallback } from 'react'
import GeneralSettingsForm, {
  GENERAL_SKELETON_SECTIONS,
} from './components/general-form'

const PreferencesSettings: React.FC = () => {
  const t = useTranslations('US_GENERAL')
  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { data, error, isLoading } = useGetUserPreferencesQuery()
  const [updateData] = useUpdateUserPreferencesGeneralMutation()
  const switchLocale = useSwitchLocale()

  // Rejects when the save fails, so the form keeps the changes. Once the new
  // language is saved, show the app in it: the UI language comes from the
  // URL prefix, not from the preference.
  const saveSettings = useCallback(
    async (settings: UserGeneral) => {
      await updateData(settings).unwrap()
      switchLocale(settings.SOGO_U_LANGUAGE)
    },
    [updateData, switchLocale]
  )

  return (
    <SettingsBlock
      description={t('page.description.string')}
      error={error}
      isLoading={isLoading}
      skeleton={
        <SettingsSectionsSkeleton sections={GENERAL_SKELETON_SECTIONS} />
      }
    >
      <GeneralSettingsForm data={data?.data} update={saveSettings} />
    </SettingsBlock>
  )
}

export default PreferencesSettings
