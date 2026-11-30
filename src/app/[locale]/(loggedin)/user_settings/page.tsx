import { redirect } from 'next/navigation'

export default async function RootPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  redirect(`/${locale}/user_settings/profile`)
}
