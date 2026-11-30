/**
 * Languages the app serves. No import here: this file is also bundled in the
 * service worker, which must not pull in next-intl.
 */
export const LOCALES: readonly string[] = ['en', 'fr']
export const DEFAULT_LOCALE = 'en'

/** Name of each language, in that language. */
export const LOCALE_NAMES: Record<string, string> = {
  en: 'English',
  de: 'Deutsch',
  fr: 'Français',
  es: 'Español',
}

/** Cookie next-intl keeps the last displayed language in. */
export const LOCALE_COOKIE = 'NEXT_LOCALE'

/** Language names SOGo 5 stored, still found on migrated accounts. */
const LEGACY_LANGUAGES: Record<string, string> = {
  French: 'fr',
  German: 'de',
  SpanishSpain: 'es',
  SpanishArgentina: 'es',
}

/**
 * Locale code of a saved language preference, `undefined` when the user never
 * chose one: "English" is the backend's default, the UI saves "en".
 */
export function localeFromPreference(
  preference: string | undefined
): string | undefined {
  if (!preference || preference === 'English') return undefined
  return LEGACY_LANGUAGES[preference] ?? preference
}

/** Language of a URL without locale: last displayed, then the browser's. */
export function detectLocale(
  cookie: string | undefined,
  acceptLanguage: string | null,
  locales: readonly string[] = LOCALES
): string {
  if (cookie && locales.includes(cookie)) return cookie

  const accepted = (acceptLanguage ?? '')
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';')
      const q = params.find((param) => param.trim().startsWith('q='))
      return {
        locale: tag.toLowerCase().split('-')[0],
        q: q ? Number(q.trim().slice(2)) : 1,
      }
    })
    .filter(({ locale, q }) => q > 0 && locales.includes(locale))
    .sort((a, b) => b.q - a.q)
  return accepted[0]?.locale ?? DEFAULT_LOCALE
}
