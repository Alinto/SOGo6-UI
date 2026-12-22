import MailSettingsPage from '@/features/user-settings/pages/mail-settings-page'

export async function generateMetadata() {
  const { settingsMetadata } = await import('@/lib/i18n/zone-metadata')
  return settingsMetadata('groups.mail.string')
}

export default function Page() {
  return <MailSettingsPage />
}
