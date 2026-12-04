jest.mock('@/lib/i18n/locales', () => ({
  ...jest.requireActual('@/lib/i18n/locales'),
  LOCALES: ['en', 'fr'],
  DEFAULT_LOCALE: 'en',
}))

import type { SerwistPlugin } from 'serwist'
import { createAppShell, type AppShellDeps } from '../sw-app-shell'

/**
 * jsdom has no Fetch API classes: minimal stand-ins for what sw-app-shell
 * reads (status, redirected, headers.get, clone, text, Response.redirect).
 */
class TestResponse {
  status: number
  redirected = false
  headers: { get: (name: string) => string | null }
  constructor(
    private body: string | null = null,
    init: { status?: number; headers?: Record<string, string> } = {}
  ) {
    this.status = init.status ?? 200
    const headers = new Map(
      Object.entries(init.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v])
    )
    this.headers = { get: (name) => headers.get(name.toLowerCase()) ?? null }
  }
  static redirect(url: string, status = 302) {
    return new TestResponse(null, { status, headers: { location: url } })
  }
  clone() {
    const copy = Object.create(TestResponse.prototype) as TestResponse
    return Object.assign(copy, this)
  }
  async text() {
    return this.body ?? ''
  }
}

class TestRequest {
  constructor(readonly url: string) {}
}

if (typeof globalThis.Response === 'undefined') {
  Object.assign(globalThis, { Response: TestResponse, Request: TestRequest })
}

const ORIGIN = 'https://mail.test'
const CACHE = 'app-shell-b'
const CHUNKS = ['/_next/static/chunks/main-b.js', '/_next/static/css/app-b.css']

/** Map-based Cache Storage: enough of the API for sw-app-shell. */
class FakeCache {
  entries = new Map<string, Response>()
  async match(key: string | Request) {
    const url = typeof key === 'string' ? key : key.url
    return this.entries.get(url)?.clone()
  }
  async put(key: string, response: Response) {
    this.entries.set(key, response)
  }
  async keys() {
    return [...this.entries.keys()].map((url) => new Request(url))
  }
}

class FakeCacheStorage {
  stores = new Map<string, FakeCache>()
  async open(name: string) {
    if (!this.stores.has(name)) this.stores.set(name, new FakeCache())
    return this.stores.get(name)!
  }
  async has(name: string) {
    return this.stores.has(name)
  }
  async keys() {
    return [...this.stores.keys()]
  }
  async delete(name: string) {
    return this.stores.delete(name)
  }
}

function html(chunks: string[] = CHUNKS): string {
  return `<html><head>${chunks
    .map((src) => `<script src="${src}" async=""></script>`)
    .join('')}</head><body></body></html>`
}

function page(
  body = html(),
  init: { status?: number; headers?: Record<string, string> } = {}
): Response {
  return new Response(body, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
    ...init,
  })
}

function setup(overrides: Partial<AppShellDeps> = {}) {
  const caches = new FakeCacheStorage()
  const fetchMock = jest.fn(async () => page())
  const offline = new Response('offline page')
  const matchOfflineFallback = jest.fn(async () => offline)
  const shell = createAppShell({
    cacheName: CACHE,
    precachedStaticPaths: new Set(CHUNKS),
    origin: ORIGIN,
    caches: caches as unknown as CacheStorage,
    fetch: fetchMock as unknown as typeof fetch,
    matchOfflineFallback,
    ...overrides,
  })
  return { caches, fetchMock, matchOfflineFallback, offline, shell }
}

type CallbackName = keyof SerwistPlugin
function callPlugin<K extends CallbackName>(
  plugin: SerwistPlugin,
  name: K,
  param: unknown
) {
  const callback = plugin[name] as unknown as (p: unknown) => unknown
  return callback(param)
}

describe('sameBuildDocument', () => {
  it('keeps a 200 HTML document of this build', async () => {
    const { shell } = setup()
    const response = page()
    await expect(shell.sameBuildDocument(response)).resolves.toBe(response)
  })

  it('refuses HTML of another build', async () => {
    const { shell } = setup()
    const other = page(html(['/_next/static/chunks/main-a.js']))
    await expect(shell.sameBuildDocument(other)).resolves.toBeNull()
  })

  it('refuses errors, redirects and non-HTML responses', async () => {
    const { shell } = setup()
    await expect(
      shell.sameBuildDocument(page(html(), { status: 500 }))
    ).resolves.toBeNull()
    const redirected = page()
    Object.defineProperty(redirected, 'redirected', { value: true })
    await expect(shell.sameBuildDocument(redirected)).resolves.toBeNull()
    const json = new Response(html(), {
      headers: { 'content-type': 'application/json' },
    })
    await expect(shell.sameBuildDocument(json)).resolves.toBeNull()
  })
})

describe('cacheKey', () => {
  it('drops query and hash', () => {
    const { shell } = setup()
    expect(shell.cacheKey('/fr/u/0/INBOX?compose=1#top')).toBe(
      `${ORIGIN}/fr/u/0/INBOX`
    )
  })
})

describe('warmStart', () => {
  it('fetches and caches a missing inbox once', async () => {
    const { caches, fetchMock, shell } = setup()
    await expect(shell.warmStart('/fr/u/0/INBOX')).resolves.toBe(true)
    await expect(shell.warmStart('/fr/u/0/INBOX')).resolves.toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      `${ORIGIN}/fr/u/0/INBOX`,
      expect.objectContaining({ credentials: 'same-origin' })
    )
    const cache = await caches.open(CACHE)
    expect(await cache.match(`${ORIGIN}/fr/u/0/INBOX`)).toBeDefined()
  })

  it('does not cache HTML of another build', async () => {
    const { caches, shell } = setup({
      fetch: (async () =>
        page(html(['/_next/static/chunks/main-c.js']))) as typeof fetch,
    })
    await expect(shell.warmStart('/en/u/0/INBOX')).resolves.toBe(false)
    expect((await caches.open(CACHE)).entries.size).toBe(0)
  })

  it('gives up when the network hangs', async () => {
    const hanging = ((_: RequestInfo | URL, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () =>
          reject(new Error('aborted'))
        )
      })) as typeof fetch
    const { shell } = setup({ fetch: hanging, warmTimeoutMs: 10 })
    await expect(shell.warmStart('/en/u/0/INBOX')).resolves.toBe(false)
  })

  it('reports a network failure without throwing', async () => {
    const { shell } = setup({
      fetch: (async () => {
        throw new TypeError('Failed to fetch')
      }) as typeof fetch,
    })
    await expect(shell.warmStart('/en/u/0/INBOX')).resolves.toBe(false)
  })
})

describe('cachedStart', () => {
  it('prefers the inbox of the request locale', async () => {
    const { caches, shell } = setup()
    const cache = await caches.open(CACHE)
    await cache.put(`${ORIGIN}/en/u/0/INBOX`, page())
    await cache.put(`${ORIGIN}/fr/u/0/INBOX`, page())
    await expect(shell.cachedStart(`${ORIGIN}/fr/calendars`)).resolves.toBe(
      '/fr/u/0/INBOX'
    )
  })

  it('falls back to the inbox of another locale', async () => {
    const { caches, shell } = setup()
    await (await caches.open(CACHE)).put(`${ORIGIN}/en/u/0/INBOX`, page())
    await expect(shell.cachedStart(`${ORIGIN}/fr/calendars`)).resolves.toBe(
      '/en/u/0/INBOX'
    )
  })

  it('returns null without a cached inbox', async () => {
    const { caches, shell } = setup()
    await expect(shell.cachedStart(`${ORIGIN}/`)).resolves.toBeNull()
    await (await caches.open(CACHE)).put(`${ORIGIN}/en/calendars`, page())
    await expect(shell.cachedStart(`${ORIGIN}/`)).resolves.toBeNull()
  })
})

describe('cachePlugin', () => {
  it('uses the query-less URL as cache key', async () => {
    const { shell } = setup()
    await expect(
      callPlugin(shell.cachePlugin, 'cacheKeyWillBeUsed', {
        request: new Request(`${ORIGIN}/en/u/0/INBOX?compose=1`),
        mode: 'write',
      })
    ).resolves.toBe(`${ORIGIN}/en/u/0/INBOX`)
  })

  it('caches the inbox after another page of the same locale', async () => {
    const { caches, fetchMock, shell } = setup()
    const waitUntil = jest.fn()
    await callPlugin(shell.cachePlugin, 'cacheDidUpdate', {
      request: new Request(`${ORIGIN}/fr/calendars`),
      event: { waitUntil },
    })
    await waitUntil.mock.calls[0][0]
    expect(fetchMock).toHaveBeenCalledWith(
      `${ORIGIN}/fr/u/0/INBOX`,
      expect.anything()
    )
    const cache = await caches.open(CACHE)
    expect(await cache.match(`${ORIGIN}/fr/u/0/INBOX`)).toBeDefined()
  })

  it('does not refetch the inbox after caching the inbox itself', async () => {
    const { fetchMock, shell } = setup()
    await callPlugin(shell.cachePlugin, 'cacheDidUpdate', {
      request: new Request(`${ORIGIN}/fr/u/0/INBOX`),
      event: { waitUntil: jest.fn() },
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('fallbackPlugin', () => {
  it('redirects an uncached page to the cached inbox', async () => {
    const { caches, shell } = setup()
    await (await caches.open(CACHE)).put(`${ORIGIN}/en/u/0/INBOX`, page())
    const response = (await callPlugin(
      shell.fallbackPlugin,
      'handlerDidError',
      {
        request: new Request(`${ORIGIN}/`),
      }
    )) as Response
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe(`${ORIGIN}/en/u/0/INBOX`)
  })

  it('serves /~offline without a cached inbox', async () => {
    const { matchOfflineFallback, offline, shell } = setup()
    await expect(
      callPlugin(shell.fallbackPlugin, 'handlerDidError', {
        request: new Request(`${ORIGIN}/fr/u/0/Sent`),
      })
    ).resolves.toBe(offline)
    expect(matchOfflineFallback).toHaveBeenCalledWith('/fr/~offline')
  })

  it('never redirects the inbox to itself', async () => {
    const { caches, offline, shell } = setup()
    await (await caches.open(CACHE)).put(`${ORIGIN}/fr/u/0/INBOX`, page())
    await expect(
      callPlugin(shell.fallbackPlugin, 'handlerDidError', {
        request: new Request(`${ORIGIN}/fr/u/0/INBOX`),
      })
    ).resolves.toBe(offline)
  })
})

describe('rotate', () => {
  it('drops other builds and refetches their inboxes', async () => {
    const { caches, fetchMock, shell } = setup()
    const old = await caches.open('app-shell-a')
    await old.put(`${ORIGIN}/fr/u/0/INBOX`, page())
    await old.put(`${ORIGIN}/fr/calendars`, page())
    await caches.open('next-static')

    await shell.rotate()

    expect(await caches.keys()).toEqual(['next-static', CACHE])
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const current = await caches.open(CACHE)
    expect([...current.entries.keys()]).toEqual([`${ORIGIN}/fr/u/0/INBOX`])
  })

  it('still drops old caches when offline', async () => {
    const { caches, shell } = setup({
      fetch: (async () => {
        throw new TypeError('Failed to fetch')
      }) as typeof fetch,
    })
    await (
      await caches.open('app-shell-a')
    ).put(`${ORIGIN}/en/u/0/INBOX`, page())
    await shell.rotate()
    expect(await caches.has('app-shell-a')).toBe(false)
  })
})
