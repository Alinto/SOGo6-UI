'use client'

import { useGetFoldersQuery } from '@/features/mails/store/mails-api'
import { useProfile } from '@/features/user-profile'
import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import { useTranslations } from 'next-intl'
import React from 'react'
import MailFiltersSettingsForm, {
  FILTERS_SKELETON_SECTIONS,
} from './components/filters-form'
import {
  useGetMailFiltersSettingsQuery,
  useUpdateMailFiltersSettingsMutation,
} from './store/mail-filters-settings-api'

const MailFiltersSettings: React.FC = () => {
  const t = useTranslations('US_MAIL_FILTERS')
  const { mainAccount } = useProfile()
  const accountId = mainAccount?.id ?? '0'

  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { data, error, isLoading } = useGetMailFiltersSettingsQuery({
    accountId,
  })
  const [updateData] = useUpdateMailFiltersSettingsMutation()

  // Prefetch folders for the folder picker in filter actions.
  useGetFoldersQuery({ accountId })

  return (
    <SettingsBlock
      description={t('page.description.string')}
      error={error}
      isLoading={isLoading}
      featureDisabledMessage={t('errors_api.feature_disabled.string')}
      loadFailedMessage={t('errors_api.load_failed.string')}
      skeleton={
        <SettingsSectionsSkeleton sections={FILTERS_SKELETON_SECTIONS} />
      }
    >
      <MailFiltersSettingsForm
        data={data}
        accountId={accountId}
        update={updateData}
      />
    </SettingsBlock>
  )
}

export default MailFiltersSettings
