'use client'

import { useTranslations } from 'next-intl'
import AddressBooksSettings from '../address-books'
import SettingsGroupPage from '../components/settings-group-page'

const SECTIONS = {
  'address-books': AddressBooksSettings,
}

export default function ContactsSettingsPage() {
  const t = useTranslations('US_USER_SETTINGS')
  return (
    <SettingsGroupPage
      group="contacts"
      description={t('groups.contacts.description.string')}
      sections={SECTIONS}
    />
  )
}
