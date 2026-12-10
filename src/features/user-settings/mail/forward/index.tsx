'use client'

import { useProfile } from '@/features/user-profile'
import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import { useTranslations } from 'next-intl'
import React from 'react'
import MailForwardSettingsForm from './components/forward-form'
import {
  useGetMailForwardSettingsQuery,
  useUpdateMailForwardSettingsMutation,
} from './store/mail-forward-settings-api'

// Master switch card, then the addresses card (address list + 2 options)
const FORWARD_SKELETON_SECTIONS = [1, 3]

const MailForwardSettings: React.FC = () => {
  const t = useTranslations('US_MAIL_FORWARD')
  const { mainAccount } = useProfile()
  const accountId = mainAccount?.id ?? '0'

  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { data, error, isLoading } = useGetMailForwardSettingsQuery({
    accountId,
  })
  const [updateData] = useUpdateMailForwardSettingsMutation()

  return (
    <SettingsBlock
      description={t('page.description.string')}
      error={error}
      isLoading={isLoading}
      featureDisabledMessage={t('errors_api.feature_disabled.string')}
      loadFailedMessage={t('errors_api.load_failed.string')}
      skeleton={
        <SettingsSectionsSkeleton sections={FORWARD_SKELETON_SECTIONS} />
      }
    >
      <MailForwardSettingsForm
        data={data}
        accountId={accountId}
        update={updateData}
      />
    </SettingsBlock>
  )
}

export default MailForwardSettings
