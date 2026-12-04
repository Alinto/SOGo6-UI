jest.mock('@/lib/i18n/locales', () => ({
  ...jest.requireActual('@/lib/i18n/locales'),
  LOCALES: ['en', 'fr'],
}))

import {
  appShellCacheName,
  appShellStartPath,
  filterPrecacheEntries,
  htmlMatchesBuild,
  isAppEntryPath,
  isAppShellCacheName,
  isAppShellPath,
  isAuthLoginPath,
  isBrokenPrecacheUrl,
  isNavigationRequest,
  isPrecachedDocumentPath,
  offlineFallbackPath,
  offlineLoginPath,
  precacheBuildRevision,
  precachedStaticPaths,
  referencedBuildAssets,
  shareLocaleFromPathname,
  stripEnvSecrets,
} from '../sw-runtime'

describe('isNavigationRequest', () => {
  it('matches mode navigate even when destination is empty', () => {
    expect(isNavigationRequest({ mode: 'navigate', destination: '' })).toBe(
      true
    )
  })

  it('matches document destination', () => {
    expect(isNavigationRequest({ mode: 'cors', destination: 'document' })).toBe(
      true
    )
  })

  it('ignores script fetches', () => {
    expect(isNavigationRequest({ mode: 'cors', destination: 'script' })).toBe(
      false
    )
  })
})

describe('isBrokenPrecacheUrl', () => {
  it('drops missing public font paths and robots.txt', () => {
    expect(isBrokenPrecacheUrl('/fonts/OpenDyslexic-Regular.otf')).toBe(true)
    expect(isBrokenPrecacheUrl('/fonts/OpenDyslexic-Bold-Italic.otf')).toBe(
      true
    )
    expect(isBrokenPrecacheUrl('/robots.txt')).toBe(true)
    expect(
      isBrokenPrecacheUrl('http://localhost:3000/fonts/OpenDyslexic-Bold.otf')
    ).toBe(true)
  })

  it('keeps hashed next/font files and the offline fallback', () => {
    expect(
      isBrokenPrecacheUrl('/_next/static/media/OpenDyslexic-Regular.abc.otf')
    ).toBe(false)
    expect(isBrokenPrecacheUrl('/~offline')).toBe(false)
    expect(isBrokenPrecacheUrl('/en/~offline')).toBe(false)
    expect(isBrokenPrecacheUrl('/icons/icon-192.png')).toBe(false)
  })
})

describe('filterPrecacheEntries', () => {
  it('removes broken entries from the manifest', () => {
    expect(
      filterPrecacheEntries([
        { url: '/~offline' },
        { url: '/robots.txt' },
        '/fonts/OpenDyslexic-Italic.otf',
        { url: '/en/~offline' },
      ])
    ).toEqual([{ url: '/~offline' }, { url: '/en/~offline' }])
  })
})

describe('offlineFallbackPath', () => {
  it('uses the locale-prefixed fallback for known locales', () => {
    expect(offlineFallbackPath('https://sogo.example/en/u/0/INBOX')).toBe(
      '/en/~offline'
    )
    expect(offlineFallbackPath('https://sogo.example/fr/u/0/INBOX')).toBe(
      '/fr/~offline'
    )
    expect(offlineFallbackPath('https://sogo.example/de/calendars')).toBe(
      '/~offline'
    )
    expect(offlineFallbackPath('/es/~offline')).toBe('/~offline')
  })

  it('falls back to the unlocalized page for unknown paths', () => {
    expect(offlineFallbackPath('https://sogo.example/u/0/INBOX')).toBe(
      '/~offline'
    )
    expect(offlineFallbackPath('not a url')).toBe('/~offline')
  })
})

describe('isAuthLoginPath', () => {
  it('matches locale-prefixed login documents', () => {
    expect(isAuthLoginPath('/en/auth/login')).toBe(true)
    expect(isAuthLoginPath('/fr/auth/login/')).toBe(true)
    expect(isAuthLoginPath('/en/auth/login/pwd')).toBe(false)
    expect(isAuthLoginPath('/en/~offline')).toBe(false)
  })
})

describe('isPrecachedDocumentPath', () => {
  it('matches login and ~offline only', () => {
    expect(isPrecachedDocumentPath('/en/auth/login')).toBe(true)
    expect(isPrecachedDocumentPath('/fr/~offline')).toBe(true)
    expect(isPrecachedDocumentPath('/~offline')).toBe(true)
    expect(isPrecachedDocumentPath('/en/u/0/INBOX')).toBe(false)
    expect(isPrecachedDocumentPath('/en/calendars')).toBe(false)
  })
})

describe('offlineLoginPath', () => {
  it('uses the locale-prefixed login page', () => {
    expect(offlineLoginPath('https://sogo.example/fr/u/0/INBOX')).toBe(
      '/fr/auth/login'
    )
    expect(offlineLoginPath('https://sogo.example/de/calendars')).toBe(
      '/en/auth/login'
    )
  })

  it('defaults to English when the path has no locale', () => {
    expect(offlineLoginPath('https://sogo.example/u/0/INBOX')).toBe(
      '/en/auth/login'
    )
    expect(offlineLoginPath('not a url')).toBe('/en/auth/login')
  })
})

describe('shareLocaleFromPathname', () => {
  it('keeps known locales and falls back to English', () => {
    expect(shareLocaleFromPathname('/fr/share')).toBe('fr')
    expect(shareLocaleFromPathname('/share')).toBe('en')
    expect(shareLocaleFromPathname('/xx/share')).toBe('en')
  })
})

describe('stripEnvSecrets', () => {
  it('drops the login prefill password and keeps boot config', () => {
    expect(
      stripEnvSecrets({
        REACT_APP_API_BASE_URL: '/api',
        LOGIN_PREFILL_EMAIL: 'qa@example.org',
        LOGIN_PREFILL_PASSWORD: 'secret',
      })
    ).toEqual({
      REACT_APP_API_BASE_URL: '/api',
      LOGIN_PREFILL_EMAIL: 'qa@example.org',
    })
  })

  it('rejects non-object payloads', () => {
    expect(stripEnvSecrets(null)).toBeNull()
    expect(stripEnvSecrets([])).toBeNull()
    expect(stripEnvSecrets('x')).toBeNull()
  })
})

describe('app shell cache names', () => {
  it('names one cache per build revision', () => {
    expect(appShellCacheName('abc123')).toBe('app-shell-abc123')
    expect(isAppShellCacheName('app-shell-abc123')).toBe(true)
    expect(isAppShellCacheName('app-shell')).toBe(false)
    expect(isAppShellCacheName('pages')).toBe(false)
  })
})

describe('isAppShellPath', () => {
  it('matches logged-in pages of known locales', () => {
    expect(isAppShellPath('/fr/u/0/INBOX')).toBe(true)
    expect(isAppShellPath('/en/u/0/INBOX/42')).toBe(true)
    expect(isAppShellPath('/en/calendars')).toBe(true)
    expect(isAppShellPath('/en/address_books/personal')).toBe(true)
    expect(isAppShellPath('/fr/user_settings/mail')).toBe(true)
  })

  it('ignores auth, admin, offline and unknown locales', () => {
    expect(isAppShellPath('/fr/auth/login')).toBe(false)
    expect(isAppShellPath('/fr/admin_panel')).toBe(false)
    expect(isAppShellPath('/fr/~offline')).toBe(false)
    expect(isAppShellPath('/de/u/0/INBOX')).toBe(false)
    expect(isAppShellPath('/fr/users')).toBe(false)
    expect(isAppShellPath('/')).toBe(false)
  })
})

describe('isAppEntryPath', () => {
  it('matches the root and locale roots only', () => {
    expect(isAppEntryPath('/')).toBe(true)
    expect(isAppEntryPath('/fr')).toBe(true)
    expect(isAppEntryPath('/en/')).toBe(true)
    expect(isAppEntryPath('/de')).toBe(false)
    expect(isAppEntryPath('/fr/u/0/INBOX')).toBe(false)
    expect(isAppEntryPath('/~offline')).toBe(false)
  })
})

describe('appShellStartPath', () => {
  it('opens the inbox in the request locale, else the default one', () => {
    expect(appShellStartPath('https://mail.test/fr/calendars')).toBe(
      '/fr/u/0/INBOX'
    )
    expect(appShellStartPath('https://mail.test/')).toBe('/en/u/0/INBOX')
  })
})

describe('precacheBuildRevision', () => {
  it('reads the revision of the precached /~offline document', () => {
    expect(
      precacheBuildRevision([
        '/icons/icon-192.png',
        { url: '/_next/static/chunks/a.js', revision: null },
        { url: '/fr/~offline', revision: 'sha-fr' },
        { url: '/~offline', revision: 'sha-1' },
      ])
    ).toBe('sha-1')
  })

  it('falls back to dev without a manifest', () => {
    expect(precacheBuildRevision(undefined)).toBe('dev')
    expect(precacheBuildRevision([{ url: '/~offline', revision: null }])).toBe(
      'dev'
    )
  })
})

describe('build check of cached HTML', () => {
  const precached = precachedStaticPaths([
    { url: '/_next/static/chunks/main-aaa.js' },
    { url: '/_next/static/chunks/app/page-bbb.js' },
    '/_next/static/css/app-ccc.css',
    { url: '/icons/icon-192.png' },
  ])

  const html = [
    '<link rel="stylesheet" href="/_next/static/css/app-ccc.css"/>',
    '<script src="/_next/static/chunks/main-aaa.js" async=""></script>',
    '<script>self.__next_f.push([1,"2:I[\\"/_next/static/chunks/app/page-bbb.js\\"]"])</script>',
    '<link rel="preload" href="/_next/static/media/font-ddd.woff2"/>',
  ].join('')

  it('keeps only /_next/static paths of the precache', () => {
    expect([...precached].sort()).toEqual([
      '/_next/static/chunks/app/page-bbb.js',
      '/_next/static/chunks/main-aaa.js',
      '/_next/static/css/app-ccc.css',
    ])
  })

  it('lists the scripts and stylesheets an HTML document loads', () => {
    expect(referencedBuildAssets(html).sort()).toEqual([
      '/_next/static/chunks/app/page-bbb.js',
      '/_next/static/chunks/main-aaa.js',
      '/_next/static/css/app-ccc.css',
    ])
  })

  it('accepts HTML whose chunks are all precached by this worker', () => {
    expect(htmlMatchesBuild(html, precached)).toBe(true)
  })

  it('rejects HTML of another build', () => {
    const newer = html.replace('main-aaa.js', 'main-zzz.js')
    expect(htmlMatchesBuild(newer, precached)).toBe(false)
  })

  it('rejects HTML that loads no build chunk (error or proxy page)', () => {
    expect(htmlMatchesBuild('<html><body>502</body></html>', precached)).toBe(
      false
    )
  })
})
