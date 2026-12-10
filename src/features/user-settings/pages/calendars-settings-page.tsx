'use client'

import { useTranslations } from 'next-intl'
import CalendarsCategoriesSettings from '../calendar/categories'
import CalendarsGeneralSettings from '../calendar/general'
import SettingsGroupPage from '../components/settings-group-page'

const SECTIONS = {
  general: CalendarsGeneralSettings,
  labels: CalendarsCategoriesSettings,
}

export default function CalendarsSettingsPage() {
  const t = useTranslations('US_USER_SETTINGS')
  return (
    <SettingsGroupPage
      group="calendars"
      description={t('groups.calendars.description.string')}
      sections={SECTIONS}
    />
  )
}
