import AccountSettingsPage from '@/features/user-settings/pages/account-settings-page'

export async function generateMetadata() {
  const { settingsMetadata } = await import('@/lib/i18n/zone-metadata')
  return settingsMetadata('groups.account.string')
}

export default function Page() {
  return <AccountSettingsPage />
}
