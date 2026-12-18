'use client'

import MailKeysSettings from '@/features/mails/crypto/components/mail-keys-settings'
import { useTranslations } from 'next-intl'
import SettingsGroupPage from '../components/settings-group-page'
import MailCategoriesSettings from '../mail/categories'
import MailExternalAccountSettings from '../mail/external-accounts'
import MailFiltersSettings from '../mail/filters'
import MailForwardSettings from '../mail/forward'
import MailGeneralSettings from '../mail/general'
import MailNotificationsSettings from '../mail/notifications'
import MailVacationSettings from '../mail/vacation'

const SECTIONS = {
  general: MailGeneralSettings,
  labels: MailCategoriesSettings,
  'external-accounts': MailExternalAccountSettings,
  filters: MailFiltersSettings,
  vacation: MailVacationSettings,
  forward: MailForwardSettings,
  notifications: MailNotificationsSettings,
  keys: MailKeysSettings,
}

export default function MailSettingsPage() {
  const t = useTranslations('US_USER_SETTINGS')
  return (
    <SettingsGroupPage
      group="mail"
      description={t('groups.mail.description.string')}
      sections={SECTIONS}
    />
  )
}
