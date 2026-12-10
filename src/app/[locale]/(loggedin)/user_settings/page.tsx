import { SETTINGS_GROUPS } from '@/features/user-settings/settings-groups'
import { redirect } from 'next/navigation'

export default async function RootPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  redirect(`/${locale}${SETTINGS_GROUPS.account}`)
}
