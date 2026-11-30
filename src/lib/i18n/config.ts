import { defineRouting } from 'next-intl/routing'
import { DEFAULT_LOCALE, LOCALES } from './locales'

export function getLocales() {
  return [...LOCALES]
}

export function getDefaultLocale() {
  return DEFAULT_LOCALE
}

export const routing = defineRouting({
  locales: getLocales(),
  defaultLocale: getDefaultLocale(),
  localePrefix: 'always',
  localeDetection: true,
})
