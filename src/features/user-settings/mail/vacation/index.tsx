'use client'

import { useProfile } from '@/features/user-profile'
import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import { useTranslations } from 'next-intl'
import React from 'react'
import MailVacationSettingsForm, {
  VACATION_SKELETON_SECTIONS,
} from './components/vacation-form'
import {
  useGetMailVacationSettingsQuery,
  useUpdateMailVacationSettingsMutation,
} from './store/mail-vacation-settings-api'

const MailVacationSettings: React.FC = () => {
  const t = useTranslations('US_MAIL_VACATIONS')
  const { mainAccount, timezone, vacationAllowResponseAlways } = useProfile()
  const accountId = mainAccount?.id ?? '0'

  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { data, error, isLoading } = useGetMailVacationSettingsQuery({
    accountId,
  })
  const [updateData] = useUpdateMailVacationSettingsMutation()

  return (
    <SettingsBlock
      description={t('page.description.string')}
      error={error}
      isLoading={isLoading}
      featureDisabledMessage={t('errors_api.feature_disabled.string')}
      loadFailedMessage={t('errors_api.load_failed.string')}
      skeleton={
        <SettingsSectionsSkeleton sections={VACATION_SKELETON_SECTIONS} />
      }
    >
      <MailVacationSettingsForm
        data={data}
        accountId={accountId}
        timezone={timezone}
        vacationAllowResponseAlways={vacationAllowResponseAlways}
        update={updateData}
      />
    </SettingsBlock>
  )
}

export default MailVacationSettings
