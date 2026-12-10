'use client'

import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import {
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesSecurityMutation,
} from '@/features/user-settings/store/user-preferences-api'
import type { UserSecurity } from '@/features/user-settings/store/user-preferences-api-types'
import { useTranslations } from 'next-intl'
import React, { useCallback } from 'react'
import PasswordForm from './components/password-form'
import TotpSettingsForm from './components/totp-form'

const SecuritySettings: React.FC = () => {
  const t = useTranslations('US_SECURITY')
  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { data, error, isLoading } = useGetUserPreferencesQuery()
  const [updateSecurity] = useUpdateUserPreferencesSecurityMutation()

  const saveSecurity = useCallback(
    (settings: UserSecurity) => updateSecurity(settings).unwrap(),
    [updateSecurity]
  )

  return (
    <SettingsBlock
      description={t('page.description.string')}
      error={error}
      isLoading={isLoading}
      skeleton={<SettingsSectionsSkeleton sections={[4, 1]} />}
    >
      <div className="space-y-8">
        <PasswordForm />
        <TotpSettingsForm data={data?.data} update={saveSecurity} />
      </div>
    </SettingsBlock>
  )
}

export default SecuritySettings
