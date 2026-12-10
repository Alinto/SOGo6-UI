'use client'

import SettingsBlock from '@/features/user-settings/components/settings-block'
import { useTranslations } from 'next-intl'
import React from 'react'
import MfaSettings from './components/mfa-settings'
import PasswordForm from './components/password-form'

// Each form loads its own data (MFA status comes from the MFA API)
const SecuritySettings: React.FC = () => {
  const t = useTranslations('US_SECURITY')

  return (
    <SettingsBlock description={t('page.description.string')}>
      <div className="space-y-8">
        <PasswordForm />
        <MfaSettings />
      </div>
    </SettingsBlock>
  )
}

export default SecuritySettings
