'use client'

import { PageLoader } from '@/components/lazy-components'
import { useTranslations } from 'next-intl'
import React from 'react'
import GeneralSettingsForm from './components/general-form'
import NewMailNotificationsSettings from './components/new-mail-notifications-settings'

import { ThemeProvider } from '@/components/theme-provider'
// import {
//   useGetGeneralSettingsQuery,
//   useUpdateGeneralSettingsMutation,
// } from './store/general-settings-api'

import {
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesGeneralMutation,
} from '@/features/user-settings/store/user-preferences-api'
import type { UserGeneral } from '@/features/user-settings/store/user-preferences-api-types'
import { useSwitchLocale } from '@/lib/i18n/use-switch-locale'

const GeneralSettings: React.FC = () => {
  const t = useTranslations('US_GENERAL')
  const { data, error, isFetching } = useGetUserPreferencesQuery()
  const [updateData] = useUpdateUserPreferencesGeneralMutation()
  const switchLocale = useSwitchLocale()

  // Once the new language is saved, show the app in it: the UI language
  // comes from the URL prefix, not from the preference.
  const saveSettings = async (settings: UserGeneral) => {
    try {
      await updateData(settings).unwrap()
    } catch {
      return // handled by the notification handler
    }
    switchLocale(settings.SOGO_U_LANGUAGE)
  }

  if (error) {
    return 'ERROR'
  }
  return (
    <div className="grid grid-cols-1 gap-4">
      <h2 className="text-2xl">{t('title.string')}</h2>
      <ThemeProvider />
      {isFetching ? (
        <PageLoader />
      ) : (
        <GeneralSettingsForm data={data?.data} update={saveSettings} />
      )}
      <NewMailNotificationsSettings />
    </div>
  )
}

export default GeneralSettings
