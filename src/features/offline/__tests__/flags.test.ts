import { clearEnvCache, fetchEnvVars } from '@/lib/env-service'
import {
  isPwaBgSyncEnabled,
  isPwaCalendarCacheEnabled,
  isPwaEnabled,
  isPwaMailCacheEnabled,
  isPwaOutboxEnabled,
  pwaEnabledSetting,
} from '../flags'

async function loadEnv(body: Record<string, unknown>) {
  global.fetch = jest.fn().mockResolvedValue({
    json: jest.fn().mockResolvedValue({
      REACT_APP_API_BASE_URL: '/fakeApi',
      ...body,
    }),
  }) as unknown as typeof fetch
  await fetchEnvVars()
}

describe('PWA flags', () => {
  const prev = { ...process.env }

  beforeEach(() => {
    clearEnvCache()
  })

  afterEach(() => {
    process.env = { ...prev }
    clearEnvCache()
  })

  it('stays off and unknown until /env is loaded', () => {
    expect(pwaEnabledSetting()).toBeNull()
    expect(isPwaEnabled()).toBe(false)
    expect(isPwaOutboxEnabled()).toBe(false)
  })

  it('ignores build-time NEXT_PUBLIC_PWA_* in the browser bundle', () => {
    process.env.NEXT_PUBLIC_PWA_ENABLED = 'true'
    expect(isPwaEnabled()).toBe(false)
  })

  it('treats a /env payload without PWA fields as unknown, not off', async () => {
    await loadEnv({})
    expect(pwaEnabledSetting()).toBeNull()
    expect(isPwaEnabled()).toBe(false)
  })

  it('reports off when /env says off', async () => {
    await loadEnv({ PWA_ENABLED: false, PWA_OUTBOX: false })
    expect(pwaEnabledSetting()).toBe(false)
    expect(isPwaOutboxEnabled()).toBe(false)
  })

  it('subflags follow master when enabled', async () => {
    await loadEnv({ PWA_ENABLED: true })
    expect(isPwaEnabled()).toBe(true)
    expect(isPwaOutboxEnabled()).toBe(true)
    expect(isPwaMailCacheEnabled()).toBe(true)
    expect(isPwaBgSyncEnabled()).toBe(true)
    expect(isPwaCalendarCacheEnabled()).toBe(false)
  })

  it('subflags can be turned off while master stays on', async () => {
    await loadEnv({
      PWA_ENABLED: true,
      PWA_OUTBOX: false,
      PWA_MAIL_CACHE: false,
      PWA_BG_SYNC: false,
    })
    expect(isPwaEnabled()).toBe(true)
    expect(isPwaOutboxEnabled()).toBe(false)
    expect(isPwaMailCacheEnabled()).toBe(false)
    expect(isPwaBgSyncEnabled()).toBe(false)
  })

  it('calendar cache is opt-in even when master is on', async () => {
    await loadEnv({ PWA_ENABLED: true, PWA_CALENDAR_CACHE: true })
    expect(isPwaCalendarCacheEnabled()).toBe(true)
  })

  it('reads an explicit env object', () => {
    expect(pwaEnabledSetting({ PWA_ENABLED: true })).toBe(true)
    expect(pwaEnabledSetting(null)).toBeNull()
  })
})
