import { redirectLegacySettingsUrl } from '@/features/user-settings/legacy-redirect'

// Former page, now a section of its group page.
export default function Page({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  return redirectLegacySettingsUrl(
    params,
    '/user_settings/mail/external_accounts'
  )
}
