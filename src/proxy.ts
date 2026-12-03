import { killSwitchWorkerResponse, SW_SCRIPT_PATH } from '@/app/sw-kill-switch'
import { resolvePwaFlags } from '@/lib/env-route-payload'
import { getLocales, routing } from '@/lib/i18n/config'
import { detectLocale, LOCALE_COOKIE } from '@/lib/i18n/locales'
import createMiddleware from 'next-intl/middleware'
import { NextRequest, NextResponse } from 'next/server'

export const config = {
  matcher: [
    // Skips the proxy only for whole segments, never for a prefix (/envxx, /env/…
    // are [locale] routes): Next internals, api, fakeApi, GET /env, PWA assets
    // (serwist / offline fallback / manifest), and public files, i.e. a file at
    // the root or in public/{icons,images,fonts}. Any other path, extension or
    // not, goes through the domain rules.
    '/((?!(?:_next|api|fakeApi|serwist|~offline)(?:/|$)|env/?$|manifest\\.webmanifest$|(?:(?:icons|images|fonts)/)?[^/]+\\.(?:js|css|png|jpg|jpeg|svg|gif|ico|webp|woff|woff2|ttf|eot|otf|txt|webmanifest)$).*)',
    // Mock API: only reached to be blocked in production (see isFakeApiEnabled)
    '/fakeApi/:path*',
    // Service worker script: swapped for the kill switch when the PWA is off
    '/serwist/sw.js',
  ],
}

export function isFakeApiPath(pathname: string): boolean {
  return pathname === '/fakeApi' || pathname.startsWith('/fakeApi/')
}

/** Mock routes are served outside production, or when FAKE_API_ENABLED=true. */
export function isFakeApiEnabled(
  env: Record<string, string | undefined> = process.env
): boolean {
  if (env.FAKE_API_ENABLED === 'true' || env.FAKE_API_ENABLED === '1') {
    return true
  }
  return env.NODE_ENV !== 'production'
}

// Function to generate a dynamic regex to test if pathname begins with one of the locales
export function generateLocaleRegex(locales: readonly string[]): RegExp {
  const localePattern = locales.join('|')
  return new RegExp(`^/(${localePattern})(/|$)`)
}

/** Strip port from host header before domain comparison. */
export function normalizeHostname(hostname: string): string {
  return hostname.split(':')[0].toLowerCase()
}

/** Strict hostname equality (no substring match). */
export function hostnameMatchesAdminDomain(
  hostname: string,
  domain: string
): boolean {
  const normalizedDomain = domain.trim().toLowerCase()
  if (!normalizedDomain) {
    return false
  }
  return normalizeHostname(hostname) === normalizedDomain
}

// Function to check if the request is from the admin domain
export function isAdminDomain(hostname: string): boolean {
  const adminDomains = process.env.NEXT_PUBLIC_ADMIN_DOMAINS?.split(',') || []
  return adminDomains.some((domain) =>
    hostnameMatchesAdminDomain(hostname, domain)
  )
}

// Function to check if the path is admin panel (including all sub-routes)
export function isAdminPanelPath(pathname: string): boolean {
  const locales = getLocales()
  const localePattern = locales.join('|')
  // This regex matches /[locale]/admin_panel and all its sub-routes
  const adminPathRegex = new RegExp(`^/(${localePattern})/admin_panel(/.*)?$`)
  return adminPathRegex.test(pathname)
}

// Function to check if the path is just the locale root (e.g., /en, /fr)
export function isLocaleRootPath(pathname: string): boolean {
  const locales = getLocales()
  const localePattern = locales.join('|')
  const localeRootRegex = new RegExp(`^/(${localePattern})/?$`)
  return localeRootRegex.test(pathname)
}

// Function to check if the path is auth-related (login/signup)
export function isAuthPath(pathname: string): boolean {
  const locales = getLocales()
  const localePattern = locales.join('|')
  const authPathRegex = new RegExp(`^/(${localePattern})/auth(/|$)`)
  return authPathRegex.test(pathname)
}

const intlMiddleware = createMiddleware(routing)

/** PWA / installability paths must stay un-prefixed (no /en/…). */
export function isPwaAssetPath(pathname: string): boolean {
  return (
    pathname === '/manifest.webmanifest' ||
    pathname.endsWith('.webmanifest') ||
    pathname === '/~offline' ||
    pathname.startsWith('/~offline/') ||
    pathname.startsWith('/serwist/')
  )
}

export default async function proxy(req: NextRequest) {
  const hostname = req.headers.get('host') || ''
  const pathname = req.nextUrl.pathname
  const locales = getLocales()
  const localeRegex = generateLocaleRegex(locales)

  // PWA off in this container: installed workers update to one that
  // unregisters itself (the real worker is prerendered at build time).
  if (pathname === SW_SCRIPT_PATH && !resolvePwaFlags().PWA_ENABLED) {
    return killSwitchWorkerResponse()
  }

  if (isFakeApiPath(pathname)) {
    return isFakeApiEnabled()
      ? NextResponse.next()
      : new NextResponse(null, { status: 404 })
  }

  const isAdmin = isAdminDomain(hostname)
  const isAdminPanelRoute = isAdminPanelPath(pathname)
  const isAuthRoute = isAuthPath(pathname)
  const isLocaleRoot = isLocaleRootPath(pathname)

  // Never locale-prefix PWA assets (manifest 404 under /en/… breaks installability)
  if (isPwaAssetPath(pathname)) {
    return NextResponse.next()
  }

  // Check if the pathname matches the locale regex
  if (!localeRegex.test(pathname)) {
    // Redirect to the user's language: last displayed, else the browser's
    const locale = detectLocale(
      req.cookies?.get(LOCALE_COOKIE)?.value,
      req.headers.get('accept-language'),
      locales
    )
    const queryParams = req.nextUrl.search
    const url = new URL(`/${locale}${pathname}${queryParams}`, req.url)
    return NextResponse.redirect(url)
  }

  // Domain-based routing logic
  // Allow auth routes on both domains
  if (isAuthRoute) {
    return await intlMiddleware(req)
  }

  // Admin domain - ONLY allow admin_panel routes
  if (isAdmin) {
    // If accessing locale root (e.g., /en), redirect to admin_panel
    if (isLocaleRoot) {
      const locale = pathname.split('/')[1]
      const url = new URL(`/${locale}/admin_panel`, req.url)
      return NextResponse.redirect(url)
    }

    // If NOT on admin_panel route, redirect to admin_panel
    if (!isAdminPanelRoute) {
      const locale = pathname.split('/')[1]
      const url = new URL(`/${locale}/admin_panel`, req.url)
      return NextResponse.redirect(url)
    }
  }

  // User domain - block admin_panel routes
  if (!isAdmin && isAdminPanelRoute) {
    // Allow admin routes in development mode
    if (process.env.NODE_ENV !== 'development') {
      // Redirect to home page if trying to access admin routes from user domain
      const locale = pathname.split('/')[1]
      const url = new URL(`/${locale}`, req.url)
      return NextResponse.redirect(url)
    }
  }

  const res = await intlMiddleware(req)
  return res
}
