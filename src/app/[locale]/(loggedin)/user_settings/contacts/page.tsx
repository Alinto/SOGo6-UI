import ContactsSettingsPage from '@/features/user-settings/pages/contacts-settings-page'

export async function generateMetadata() {
  const { settingsMetadata } = await import('@/lib/i18n/zone-metadata')
  return settingsMetadata('groups.contacts.string')
}

export default function Page() {
  return <ContactsSettingsPage />
}
