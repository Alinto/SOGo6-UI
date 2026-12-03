import { DEFAULT_LOCALE, LOCALES } from '../lib/i18n/locales'

/** Navigation reloads sometimes have an empty `destination` in the SW. */
export function isNavigationRequest(
  request: Pick<Request, 'mode' | 'destination'>
): boolean {
  return request.mode === 'navigate' || request.destination === 'document'
}

/** Same languages as `getLocales()` — do not import next-intl into the SW. */
export const OFFLINE_FALLBACK_LOCALES = LOCALES
export const DEFAULT_OFFLINE_LOCALE = DEFAULT_LOCALE

function localeFromRequestUrl(requestUrl: string): string | undefined {
  try {
    const first = new URL(requestUrl, 'http://localhost').pathname
      .split('/')
      .filter(Boolean)[0]
    if (first && isOfflineLocale(first)) {
      return first
    }
  } catch {
    // Invalid URL.
  }
  return undefined
}

export function isOfflineLocale(value: string): boolean {
  return OFFLINE_FALLBACK_LOCALES.includes(value)
}

/** Locale prefix for share redirects; unknown segments fall back to English. */
export function shareLocaleFromPathname(pathname: string): string {
  const first = pathname.split('/').filter(Boolean)[0]
  return first && isOfflineLocale(first) ? first : DEFAULT_OFFLINE_LOCALE
}

export function pathnameFromRequestUrl(requestUrl: string): string {
  try {
    return new URL(requestUrl, 'http://localhost').pathname
  } catch {
    return ''
  }
}

/** `/{locale}/auth/login` — precached so logout can land here while offline. */
export function isAuthLoginPath(pathname: string): boolean {
  const localePattern = OFFLINE_FALLBACK_LOCALES.join('|')
  return new RegExp(`^/(?:${localePattern})/auth/login/?$`).test(pathname)
}

/** Login or `~offline` documents — the only navigations safe to CacheFirst. */
export function isPrecachedDocumentPath(pathname: string): boolean {
  return /\/~offline\/?$/.test(pathname) || isAuthLoginPath(pathname)
}

export function offlineLoginPath(requestUrl: string): string {
  const locale = localeFromRequestUrl(requestUrl) ?? DEFAULT_OFFLINE_LOCALE
  return `/${locale}/auth/login`
}

/**
 * Document fallback for a failed navigation: `/{locale}/~offline` when the
 * request path starts with a known locale, otherwise the locale-less page.
 */
export function offlineFallbackPath(requestUrl: string): string {
  const locale = localeFromRequestUrl(requestUrl)
  return locale ? `/${locale}/~offline` : '/~offline'
}

/**
 * URLs Serwist may add to the precache manifest that 404 at install
 * (next/font serves hashed `/_next/static/media/*`, no public/robots.txt).
 */
export function isBrokenPrecacheUrl(url: string): boolean {
  const path = url.replace(/^https?:\/\/[^/]+/i, '').split('?')[0] ?? url
  return path === '/robots.txt' || path.startsWith('/fonts/OpenDyslexic')
}

export function filterPrecacheEntries<T extends string | { url: string }>(
  entries: T[] | undefined
): T[] {
  return (entries ?? []).filter((entry) => {
    const url = typeof entry === 'string' ? entry : entry.url
    return !isBrokenPrecacheUrl(url)
  })
}

/** Runtime caches created by `sw.ts` (precache lives under `serwist-precache-*`). */
export const SW_RUNTIME_CACHES = {
  ckeditor: 'ckeditor-assets',
  nextStatic: 'next-static',
  images: 'static-images',
  manifest: 'manifest',
  env: 'env',
} as const

/** Removed runtime cache (login HTML was CacheFirst for 7 days, unversioned). */
export const LEGACY_PAGES_CACHE = 'pages'

/** `/env` fields that must never be written to Cache Storage. */
const ENV_SECRET_KEYS = ['LOGIN_PREFILL_PASSWORD'] as const

/**
 * Copy of the `/env` payload safe to persist for offline cold boot:
 * the staging login prefill password stays network-only.
 */
export function stripEnvSecrets(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const copy: Record<string, unknown> = { ...(data as Record<string, unknown>) }
  for (const key of ENV_SECRET_KEYS) delete copy[key]
  return copy
}

/**
 * HTML of the app pages (inbox at least), cached network-first so the app
 * can cold-start offline. One cache per build: `app-shell-<revision>`.
 */
export const APP_SHELL_CACHE_PREFIX = 'app-shell'

/** Same value as `PWA_INBOX_PATH` (pwa-start-url.ts pulls next-intl). */
export const APP_SHELL_START_PATH = '/u/0/INBOX'

/** Logged-in route groups whose HTML may be cached (never admin_panel). */
const APP_SHELL_SECTIONS = [
  'u',
  'calendars',
  'address_books',
  'notes',
  'tasks',
  'user_settings',
] as const

export function appShellCacheName(revision: string): string {
  return `${APP_SHELL_CACHE_PREFIX}-${revision}`
}

export function isAppShellCacheName(name: string): boolean {
  return name.startsWith(`${APP_SHELL_CACHE_PREFIX}-`)
}

/** `/{locale}/u/…`, `/{locale}/calendars…`: logged-in pages of the app. */
export function isAppShellPath(pathname: string): boolean {
  const locales = OFFLINE_FALLBACK_LOCALES.join('|')
  const sections = APP_SHELL_SECTIONS.join('|')
  return new RegExp(`^/(?:${locales})/(?:${sections})(?:/|$)`).test(pathname)
}

/** `/` or `/{locale}`: entry points (the desktop client opens `/`). */
export function isAppEntryPath(pathname: string): boolean {
  const locales = OFFLINE_FALLBACK_LOCALES.join('|')
  return new RegExp(`^/(?:(?:${locales})/?)?$`).test(pathname)
}

/** Cached inbox to open for `requestUrl`: its locale, else the default. */
export function appShellStartPath(requestUrl: string): string {
  const locale = localeFromRequestUrl(requestUrl) ?? DEFAULT_OFFLINE_LOCALE
  return `/${locale}${APP_SHELL_START_PATH}`
}

/**
 * Build revision of the running worker: the revision of the precached
 * `/~offline` document (`swPrecacheRevision()` at build time).
 */
export function precacheBuildRevision(
  entries: (string | { url: string; revision?: string | null })[] | undefined
): string {
  for (const entry of entries ?? []) {
    if (typeof entry === 'string') continue
    if (entry.url === '/~offline' && entry.revision) return entry.revision
  }
  return 'dev'
}

/** Paths of the precache entries under `/_next/static/` (hashed chunks). */
export function precachedStaticPaths(
  entries: (string | { url: string })[] | undefined
): Set<string> {
  const paths = new Set<string>()
  for (const entry of entries ?? []) {
    const url = typeof entry === 'string' ? entry : entry.url
    const path = pathnameFromRequestUrl(url)
    if (path.startsWith('/_next/static/')) paths.add(path)
  }
  return paths
}

const BUILD_ASSET_PATTERN = /\/_next\/static\/[^"'\s?#)\\]+?\.(?:js|css)\b/g

/** Script and stylesheet paths of the build that an HTML document loads. */
export function referencedBuildAssets(html: string): string[] {
  return [...new Set(html.match(BUILD_ASSET_PATTERN) ?? [])]
}

/**
 * Whether `html` belongs to the same build as this worker: it loads at
 * least one build chunk, and every one of them is in the worker's precache.
 * HTML from a newer deploy (fetched while an older worker still controls
 * the page) fails this check and is not cached, so a cached document never
 * points to chunks the worker cannot serve offline.
 */
export function htmlMatchesBuild(
  html: string,
  precachedPaths: ReadonlySet<string>
): boolean {
  const assets = referencedBuildAssets(html)
  if (assets.length === 0) return false
  return assets.every((path) => precachedPaths.has(path))
}

/** Client → worker: cache the inbox HTML now (login lands there client-side). */
export const WARM_APP_SHELL_MESSAGE = 'WARM_APP_SHELL'
