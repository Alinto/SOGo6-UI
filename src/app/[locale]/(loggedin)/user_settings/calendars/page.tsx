import CalendarsSettingsPage from '@/features/user-settings/pages/calendars-settings-page'

export async function generateMetadata() {
  const { settingsMetadata } = await import('@/lib/i18n/zone-metadata')
  return settingsMetadata('groups.calendar.string')
}

export default function Page() {
  return <CalendarsSettingsPage />
}
