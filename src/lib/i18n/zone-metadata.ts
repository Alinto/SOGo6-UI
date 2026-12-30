import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

type ZoneTitleKey =
  | 'mail.string'
  | 'address_book.string'
  | 'calendar.string'
  | 'tasks.string'
  | 'notes.string'
  | 'sign_in.string'
  | 'settings.string'
  | 'admin.string'

type SettingsGroupKey =
  | 'groups.account.string'
  | 'groups.mail.string'
  | 'groups.calendar.string'
  | 'groups.contacts.string'

/** Title of a settings page: "Mail – Settings". */
export async function settingsMetadata(
  key: SettingsGroupKey
): Promise<Metadata> {
  const group = await getTranslations('US_SIDEBAR')
  const t = await getTranslations('NAVIGATION')
  // The settings layout has its own title, so the root template stops there.
  return {
    title: { absolute: `${group(key)} – ${t('settings.string')} · SOGo` },
  }
}

export async function zoneMetadata(key: ZoneTitleKey): Promise<Metadata> {
  const t = await getTranslations('NAVIGATION')
  return { title: t(key) }
}
