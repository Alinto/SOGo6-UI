'use client'

import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import {
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesMailGeneralMutation,
} from '@/features/user-settings/store/user-preferences-api'
import type { UserMailGeneral } from '@/features/user-settings/store/user-preferences-api-types'
import { useTranslations } from 'next-intl'
import React, { useCallback } from 'react'
import MailGeneralSettingsForm, {
  MAIL_GENERAL_SKELETON_SECTIONS,
} from './components/mail-general-form'

const MailGeneralSettings: React.FC = () => {
  const t = useTranslations('US_MAIL_GENERAL')
  const settingsT = useTranslations('US_USER_SETTINGS')
  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { data, error, isLoading } = useGetUserPreferencesQuery()
  const [updateData] = useUpdateUserPreferencesMailGeneralMutation()

  const save = useCallback(
    (settings: UserMailGeneral) => updateData(settings).unwrap(),
    [updateData]
  )

  return (
    <SettingsBlock
      description={t('page.description.string')}
      error={error}
      isLoading={isLoading}
      loadFailedMessage={settingsT('errors.load_failed.string')}
      skeleton={
        <SettingsSectionsSkeleton sections={MAIL_GENERAL_SKELETON_SECTIONS} />
      }
    >
      <MailGeneralSettingsForm data={data?.data} update={save} />
    </SettingsBlock>
  )
}

export default MailGeneralSettings
