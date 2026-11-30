'use client'

import { routing } from '@/lib/i18n/config'
import { usePathname, useRouter } from '@/lib/i18n/navigation'
import { useLocale } from 'next-intl'
import { useCallback } from 'react'

/**
 * Moves the current page to another UI language by rewriting the locale
 * prefix of the URL (`/en/...` → `/fr/...`), keeping the query string and hash.
 * Does nothing for the current language or one the app doesn't serve.
 */
export function useSwitchLocale() {
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()

  return useCallback(
    (newLocale: string | undefined) => {
      if (!newLocale || newLocale === locale) return
      if (!(routing.locales as readonly string[]).includes(newLocale)) return
      router.replace(
        `${pathname}${window.location.search}${window.location.hash}`,
        {
          locale: newLocale,
        }
      )
    },
    [locale, pathname, router]
  )
}
