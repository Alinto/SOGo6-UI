import type { SerwistPlugin } from 'serwist'
import {
  APP_SHELL_START_PATH,
  appShellStartPath,
  htmlMatchesBuild,
  isAppShellCacheName,
  isAppShellPath,
  offlineFallbackPath,
  pathnameFromRequestUrl,
} from './sw-runtime'

/** Inbox refetch (warm-up, activation) gives up after this delay. */
export const APP_SHELL_WARM_TIMEOUT_MS = 5000

/** Documents kept per build; the inbox is fetched again when evicted. */
export const APP_SHELL_MAX_ENTRIES = 32

export interface AppShellDeps {
  /** `app-shell-<revision>` of the running worker. */
  cacheName: string
  /** `/_next/static/*` paths in the running worker's precache. */
  precachedStaticPaths: ReadonlySet<string>
  /** Worker origin (`self.location.origin`). */
  origin: string
  caches: CacheStorage
  fetch: typeof fetch
  /** Precached `/~offline` page for a path (`serwist.matchPrecache`). */
  matchOfflineFallback: (path: string) => Promise<Response | undefined>
  warmTimeoutMs?: number
}

/**
 * Offline start on the cached inbox: the HTML of the logged-in pages is
 * cached per build, network first (see sw.ts). Kept out of sw.ts so that it
 * can be tested without a worker global scope.
 */
export function createAppShell(deps: AppShellDeps) {
  const {
    cacheName,
    precachedStaticPaths,
    origin,
    caches,
    matchOfflineFallback,
    warmTimeoutMs = APP_SHELL_WARM_TIMEOUT_MS,
  } = deps

  /**
   * Keep a page document only when it is a plain 200 HTML response of this
   * build (every chunk it loads is in this worker's precache). Redirects
   * (`/` → locale, login) and HTML of another deploy are never stored.
   */
  async function sameBuildDocument(
    response: Response
  ): Promise<Response | null> {
    if (response.status !== 200 || response.redirected) return null
    const type = response.headers.get('content-type') ?? ''
    if (!type.includes('text/html')) return null
    try {
      const html = await response.clone().text()
      return htmlMatchesBuild(html, precachedStaticPaths) ? response : null
    } catch {
      return null
    }
  }

  /** Cache key without query or hash: `?compose=1` reuses the page HTML. */
  function cacheKey(url: string): string {
    const key = new URL(url, origin)
    key.search = ''
    key.hash = ''
    return key.href
  }

  /**
   * Fetch the inbox at `path` into the cache if it is missing. Bounded by
   * `warmTimeoutMs`: it runs inside `activate`, which holds every request
   * of the page until it settles.
   */
  async function warmStart(path: string): Promise<boolean> {
    const cache = await caches.open(cacheName)
    const key = cacheKey(path)
    if (await cache.match(key)) return true
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), warmTimeoutMs)
    try {
      const response = await deps.fetch(key, {
        credentials: 'same-origin',
        signal: controller.signal,
      })
      const document = await sameBuildDocument(response)
      if (!document) return false
      await cache.put(key, document)
      return true
    } catch {
      return false
    } finally {
      clearTimeout(timer)
    }
  }

  /** Cached inbox for `requestUrl`: same locale first, else any locale. */
  async function cachedStart(requestUrl: string): Promise<string | null> {
    if (!(await caches.has(cacheName))) return null
    const cache = await caches.open(cacheName)
    const preferred = appShellStartPath(requestUrl)
    if (await cache.match(cacheKey(preferred))) return preferred
    for (const request of await cache.keys()) {
      const path = pathnameFromRequestUrl(request.url)
      if (path.endsWith(APP_SHELL_START_PATH) && isAppShellPath(path)) {
        return path
      }
    }
    return null
  }

  const cachePlugin: SerwistPlugin = {
    cacheKeyWillBeUsed: async ({ request }) => cacheKey(request.url),
    cacheWillUpdate: ({ response }) => sameBuildDocument(response),
    cacheDidUpdate: async ({ request, event }) => {
      // The inbox is the offline entry point: cache it even when the user
      // only opened another page (calendar, a mail…) while online.
      const start = appShellStartPath(request.url)
      if (pathnameFromRequestUrl(request.url) === start) return
      const warm = warmStart(start)
      try {
        event?.waitUntil(warm)
      } catch {
        // Event no longer extendable: the fetch still runs.
      }
    },
  }

  /**
   * Navigation that the network and the cache could not answer: open the
   * cached inbox (redirect, so the URL matches the page), else the
   * precached `/~offline` page. Replaces Serwist's `fallbacks` plugin on
   * these routes (it is only added to strategies without `handlerDidError`).
   */
  const fallbackPlugin: SerwistPlugin = {
    handlerDidError: async ({ request }) => {
      const start = await cachedStart(request.url).catch(() => null)
      if (start && start !== pathnameFromRequestUrl(request.url)) {
        return Response.redirect(new URL(start, origin).href, 302)
      }
      return matchOfflineFallback(offlineFallbackPath(request.url))
    },
  }

  /**
   * On activation: drop app-shell caches of other builds (their HTML points
   * to chunks the new precache no longer holds), then refetch the inboxes
   * they held so an offline start keeps working after an update. Offline,
   * the refetch fails and the next online visit caches the inbox again.
   */
  async function rotate(): Promise<void> {
    const stale = (await caches.keys()).filter(
      (name) => isAppShellCacheName(name) && name !== cacheName
    )
    const starts = new Set<string>()
    for (const name of stale) {
      const cache = await caches.open(name)
      for (const request of await cache.keys()) {
        starts.add(appShellStartPath(request.url))
      }
      await caches.delete(name)
    }
    await Promise.all([...starts].map((path) => warmStart(path)))
  }

  return {
    sameBuildDocument,
    cacheKey,
    warmStart,
    cachedStart,
    cachePlugin,
    fallbackPlugin,
    rotate,
  }
}
