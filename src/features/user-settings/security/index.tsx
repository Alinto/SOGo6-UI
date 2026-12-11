'use client'

import { useProfile } from '@/features/user-profile'
import SettingsBlock from '@/features/user-settings/components/settings-block'
import { useTranslations } from 'next-intl'
import React from 'react'
import MfaSettings from './components/mfa-settings'
import PasswordForm from './components/password-form'

// Each form loads its own data (MFA status comes from the MFA API).
// Each one has its own domain flag; the section is hidden from the navigation
// when both are off.
const SecuritySettings: React.FC = () => {
  const t = useTranslations('US_SECURITY')
  const { passwordChangeEnabled, mfaAvailable } = useProfile()

  return (
    <SettingsBlock description={t('page.description.string')}>
      <div className="space-y-8">
        {passwordChangeEnabled && <PasswordForm />}
        {mfaAvailable && <MfaSettings />}
      </div>
    </SettingsBlock>
  )
}

export default SecuritySettings
