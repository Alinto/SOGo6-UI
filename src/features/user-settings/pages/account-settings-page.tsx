'use client'

import { useTranslations } from 'next-intl'
import SettingsGroupPage from '../components/settings-group-page'
import PreferencesSettings from '../general'
import ProfileSettings from '../profile'
import SecuritySettings from '../security'

const SECTIONS = {
  profile: ProfileSettings,
  security: SecuritySettings,
  preferences: PreferencesSettings,
}

export default function AccountSettingsPage() {
  const t = useTranslations('US_USER_SETTINGS')
  return (
    <SettingsGroupPage
      group="account"
      description={t('groups.account.description.string')}
      sections={SECTIONS}
    />
  )
}
