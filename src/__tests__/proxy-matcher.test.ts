jest.mock('next-intl/middleware', () => ({
  __esModule: true,
  default: () => jest.fn(),
}))

jest.mock('next/server', () => ({ NextResponse: {}, NextRequest: class {} }))

// Next's build helpers subclass the global Request at load time, which jsdom
// does not provide. Only the class needs to exist: no request is built here.
if (typeof globalThis.Request === 'undefined') {
  Object.assign(globalThis, { Request: class {} })
}

// Compile the matcher the way `next build` does
type Matchers = unknown[]
const { getMiddlewareMatchers } = jest.requireActual<{
  getMiddlewareMatchers: (matcher: unknown, nextConfig: object) => Matchers
}>('next/dist/build/analysis/get-page-static-info')
const { getMiddlewareRouteMatcher } = jest.requireActual<{
  getMiddlewareRouteMatcher: (
    matchers: Matchers
  ) => (pathname: string, req: unknown, query: object) => boolean
}>('next/dist/shared/lib/router/utils/middleware-route-matcher')
const { config } = jest.requireActual<typeof import('../proxy')>('../proxy')

const matches = getMiddlewareRouteMatcher(
  getMiddlewareMatchers(config.matcher, {})
)

function runsProxy(path: string): boolean {
  // No `has` / `missing` conditions: the request is never read
  return matches(path, undefined, {})
}

// OP#3252: the domain rules were bypassed through /env/… or an URL with an extension
describe('proxy matcher', () => {
  it.each([
    '/',
    '/en',
    '/en/u/0/INBOX',
    '/en/admin_panel',
    '/en/auth/login',
    // Locale-like segments that only share a prefix with an excluded route
    '/env/admin_panel',
    '/env/auth/login',
    '/env/u/0/INBOX',
    '/envxx/admin_panel',
    '/apix/admin_panel',
    '/_nextx/admin_panel',
    '/serwistx/admin_panel',
    // App routes with a file extension are still app routes
    '/en/u/0/x.png',
    '/en/admin_panel/x.js',
    '/en/u/0/INBOX/report.pdf',
    '/env/admin_panel.css',
    // Extension on a folder that is not a public asset folder
    '/en/icons/icon-192.png',
    '/icons/admin_panel/x.png',
    // RSC transport requests of app routes
    '/en/u/0/INBOX.rsc',
    '/env/admin_panel.rsc',
    // Mock API is always seen by the proxy (404 in production)
    '/fakeApi',
    '/fakeApi/auth/email',
  ])('runs the proxy on %s', (path) => {
    expect(runsProxy(path)).toBe(true)
  })

  it.each([
    '/env',
    '/env/',
    '/api/user/v1/mailboxes',
    '/_next/static/chunks/main.js',
    '/_next/image',
    '/serwist/sw.js',
    '/serwist/sw.js.map',
    '/~offline',
    '/manifest.webmanifest',
    '/robots.txt',
    '/favicon.ico',
    '/icons/icon-192.png',
    '/icons/splash-dark-1290x2796.png',
    '/images/sogo-compact.svg',
    '/images/sogo.ico',
    '/fonts/OpenDyslexic-Regular.otf',
    // Unknown first segment: [locale]/layout answers 404
    '/en.png',
  ])('does not run the proxy on %s', (path) => {
    expect(runsProxy(path)).toBe(false)
  })
})
