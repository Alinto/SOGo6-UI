'use client'

import { useProfile } from '@/features/user-profile'
import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import { useTranslations } from 'next-intl'
import React from 'react'
import MailNotificationsSettingForm, {
  NOTIFICATIONS_SKELETON_SECTIONS,
} from './components/notifications-form'
import {
  useGetMailNotificationSettingsQuery,
  useUpdateMailNotificationSettingsMutation,
} from './store/mail-notifications-settings-api'

const MailNotificationsSettings: React.FC = () => {
  const t = useTranslations('US_MAIL_NOTIFICATIONS')
  const { mainAccount } = useProfile()
  const accountId = mainAccount?.id ?? '0'

  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { data, error, isLoading } = useGetMailNotificationSettingsQuery({
    accountId,
  })
  const [updateData] = useUpdateMailNotificationSettingsMutation()

  return (
    <SettingsBlock
      description={t('page.description.string')}
      error={error}
      isLoading={isLoading}
      featureDisabledMessage={t('errors_api.feature_disabled.string')}
      loadFailedMessage={t('errors_api.load_failed.string')}
      skeleton={
        <SettingsSectionsSkeleton sections={NOTIFICATIONS_SKELETON_SECTIONS} />
      }
    >
      <MailNotificationsSettingForm
        data={data}
        accountId={accountId}
        update={updateData}
      />
    </SettingsBlock>
  )
}

export default MailNotificationsSettings
