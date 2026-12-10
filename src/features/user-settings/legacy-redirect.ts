import { redirect } from 'next/navigation'
import { LEGACY_SETTINGS_URLS, type LegacySettingsUrl } from './settings-groups'

/** Server-side redirect from a former settings URL to its section anchor. */
export async function redirectLegacySettingsUrl(
  params: Promise<{ locale: string }>,
  from: LegacySettingsUrl
): Promise<never> {
  const { locale } = await params
  redirect(`/${locale}${LEGACY_SETTINGS_URLS[from]}`)
}
