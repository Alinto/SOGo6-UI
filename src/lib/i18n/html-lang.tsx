'use client'

import { useLocale } from 'next-intl'
import { useEffect } from 'react'

/**
 * Keeps `<html lang>` right when the language changes without a page load: the
 * root layout is not rendered again, and screen readers would go on with the
 * former voice.
 */
export function HtmlLang() {
  const locale = useLocale()

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  return null
}
