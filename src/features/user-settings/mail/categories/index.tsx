'use client'

import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import {
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesMailCategoryMutation,
} from '@/features/user-settings/store/user-preferences-api'
import type { UserMailCategory } from '@/features/user-settings/store/user-preferences-api-types'
import { useTranslations } from 'next-intl'
import React, { useCallback } from 'react'
import {
  MAIL_CATEGORIES_SKELETON_SECTIONS,
  MailCategoriesSettingsForm,
} from './components/mail-categories-form'

const MailCategoriesSettings: React.FC = () => {
  const t = useTranslations('US_MAIL_CATEGORY_LABELS')
  const settingsT = useTranslations('US_USER_SETTINGS')
  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { data, error, isLoading } = useGetUserPreferencesQuery()
  const [updateMail] = useUpdateUserPreferencesMailCategoryMutation()

  const save = useCallback(
    (settings: UserMailCategory) => updateMail(settings).unwrap(),
    [updateMail]
  )

  return (
    <SettingsBlock
      description={t('page.description.string')}
      error={error}
      isLoading={isLoading}
      loadFailedMessage={settingsT('errors.load_failed.string')}
      skeleton={
        <SettingsSectionsSkeleton
          sections={MAIL_CATEGORIES_SKELETON_SECTIONS}
        />
      }
    >
      <MailCategoriesSettingsForm data={data?.data} update={save} />
    </SettingsBlock>
  )
}

export default MailCategoriesSettings
