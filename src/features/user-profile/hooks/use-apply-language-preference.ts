'use client'

import { localeFromPreference } from '@/lib/i18n/locales'
import { useSwitchLocale } from '@/lib/i18n/use-switch-locale'
import { useEffect } from 'react'
import { useProfile } from './use-profile'

const APPLIED_KEY = 'sogo-language-applied-for'

/** To call on logout, so that the next login applies the preference again. */
export function resetAppliedLanguagePreference() {
  try {
    sessionStorage.removeItem(APPLIED_KEY)
  } catch {
    // storage unavailable
  }
}

/**
 * Shows the app in the language saved in the user's preferences, once per
 * login (and per tab): the user can still move to another language by URL.
 * A user who never chose one is left where they are.
 */
export function useApplyLanguagePreference() {
  const { user, profile, language } = useProfile()
  const switchLocale = useSwitchLocale()
  const uid = user?.uid

  useEffect(() => {
    if (!uid || !profile || navigator.onLine === false) return
    try {
      if (sessionStorage.getItem(APPLIED_KEY) === uid) return
      sessionStorage.setItem(APPLIED_KEY, uid)
    } catch {
      // Without a marker, the language would be forced on every load.
      return
    }
    switchLocale(localeFromPreference(language))
  }, [uid, profile, language, switchLocale])
}
