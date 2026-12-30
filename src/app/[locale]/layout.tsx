// import localFont from "next/font/local";
import { ThemesClient } from '@/features/themes/themes-client'
// import { getThemesServer } from '@/features/themes/themes-server'
import { EnvGate } from '@/components/env-gate'
import LiveAnnouncer from '@/components/live-announcer'
import { getLocales } from '@/lib/i18n/config'
import { HtmlLang } from '@/lib/i18n/html-lang'
import { LocalizedFormErrors } from '@/lib/i18n/localized-form-errors'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { notFound } from 'next/navigation'
import React from 'react'

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ locale: string }>
}>) {
  const { locale } = await params
  // Any first segment lands here (/env/admin_panel, /envxx/u/0/INBOX, /x.png):
  // without a locale the proxy may never have seen the request, so the domain
  // rules were not applied.
  if (!getLocales().includes(locale)) {
    notFound()
  }
  // Providing all messages to the client
  // side is the easiest way to get started
  const messages = await getMessages()

  // Fetch themes on the server side
  // const themes = await getThemesServer()

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <HtmlLang />
      <LocalizedFormErrors />
      <LiveAnnouncer />
      <ThemesClient themes={null} />
      <EnvGate>{children}</EnvGate>
    </NextIntlClientProvider>
  )
}
