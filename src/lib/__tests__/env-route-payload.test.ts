import { buildEnvRoutePayload, resolvePwaFlags } from '@/lib/env-route-payload'

describe('buildEnvRoutePayload', () => {
  it('exposes login prefill values outside production', () => {
    const payload = buildEnvRoutePayload({
      NODE_ENV: 'development',
      LOGIN_PREFILL_EMAIL: 'dev@example.org',
      LOGIN_PREFILL_PASSWORD: 'dev-secret',
    })

    expect(payload.LOGIN_PREFILL_EMAIL).toBe('dev@example.org')
    expect(payload.LOGIN_PREFILL_PASSWORD).toBe('dev-secret')
  })

  it('strips login prefill values in production unless LOGIN_PREFILL_ENABLED', () => {
    const payload = buildEnvRoutePayload({
      NODE_ENV: 'production',
      LOGIN_PREFILL_EMAIL: 'prod@example.org',
      LOGIN_PREFILL_PASSWORD: 'prod-secret',
    })

    expect(payload.LOGIN_PREFILL_EMAIL).toBe('')
    expect(payload.LOGIN_PREFILL_PASSWORD).toBe('')
    expect(payload.REACT_APP_API_BASE_URL).toBeUndefined()
  })

  it('exposes login prefill in production when LOGIN_PREFILL_ENABLED is true', () => {
    const payload = buildEnvRoutePayload({
      NODE_ENV: 'production',
      LOGIN_PREFILL_ENABLED: 'true',
      LOGIN_PREFILL_EMAIL: 'qa@example.org',
      LOGIN_PREFILL_PASSWORD: 'qa-secret',
    })

    expect(payload.LOGIN_PREFILL_EMAIL).toBe('qa@example.org')
    expect(payload.LOGIN_PREFILL_PASSWORD).toBe('qa-secret')
  })

  it('treats LOGIN_PREFILL_ENABLED=1 as enabled in production', () => {
    const payload = buildEnvRoutePayload({
      NODE_ENV: 'production',
      LOGIN_PREFILL_ENABLED: '1',
      LOGIN_PREFILL_EMAIL: 'qa@example.org',
      LOGIN_PREFILL_PASSWORD: 'qa-secret',
    })

    expect(payload.LOGIN_PREFILL_EMAIL).toBe('qa@example.org')
    expect(payload.LOGIN_PREFILL_PASSWORD).toBe('qa-secret')
  })

  it('includes NEXT_PUBLIC_ADMIN_DOMAINS in the payload', () => {
    const payload = buildEnvRoutePayload({
      NODE_ENV: 'test',
      NEXT_PUBLIC_ADMIN_DOMAINS: 'admin.example.com,ops.example.com',
    })

    expect(payload.NEXT_PUBLIC_ADMIN_DOMAINS).toBe(
      'admin.example.com,ops.example.com'
    )
  })

  it('defaults SSE_ENABLED to false in development unless explicitly enabled', () => {
    const payload = buildEnvRoutePayload({ NODE_ENV: 'development' })
    expect(payload.SSE_ENABLED).toBe(false)
  })

  it('defaults SSE_ENABLED to true in production unless explicitly disabled', () => {
    const payload = buildEnvRoutePayload({
      NODE_ENV: 'production',
      SSE_ENABLED: 'false',
    })
    expect(payload.SSE_ENABLED).toBe(false)
  })
})

describe('PWA flags in the /env payload', () => {
  const allOff = {
    PWA_ENABLED: false,
    PWA_OUTBOX: false,
    PWA_MAIL_CACHE: false,
    PWA_BG_SYNC: false,
    PWA_CALENDAR_CACHE: false,
  }

  it('keeps the PWA off by default', () => {
    expect(buildEnvRoutePayload({ NODE_ENV: 'production' })).toMatchObject(
      allOff
    )
  })

  it('turns outbox, mail cache and background sync on with the master flag', () => {
    expect(buildEnvRoutePayload({ PWA_ENABLED: 'true' })).toMatchObject({
      PWA_ENABLED: true,
      PWA_OUTBOX: true,
      PWA_MAIL_CACHE: true,
      PWA_BG_SYNC: true,
      PWA_CALENDAR_CACHE: false,
    })
  })

  it('lets sub-options be turned off, and the calendar cache on', () => {
    expect(
      resolvePwaFlags({
        PWA_ENABLED: '1',
        PWA_OUTBOX: 'false',
        PWA_MAIL_CACHE: '0',
        PWA_BG_SYNC: 'false',
        PWA_CALENDAR_CACHE: 'true',
      })
    ).toEqual({
      PWA_ENABLED: true,
      PWA_OUTBOX: false,
      PWA_MAIL_CACHE: false,
      PWA_BG_SYNC: false,
      PWA_CALENDAR_CACHE: true,
    })
  })

  it('keeps every sub-option off while the master flag is off', () => {
    expect(
      resolvePwaFlags({
        PWA_ENABLED: 'false',
        PWA_OUTBOX: 'true',
        PWA_CALENDAR_CACHE: 'true',
      })
    ).toEqual(allOff)
  })

  it('falls back to the legacy NEXT_PUBLIC_PWA_* variables', () => {
    expect(
      resolvePwaFlags({
        NEXT_PUBLIC_PWA_ENABLED: 'true',
        NEXT_PUBLIC_PWA_OUTBOX: 'false',
        NEXT_PUBLIC_PWA_CALENDAR_CACHE: 'true',
      })
    ).toMatchObject({
      PWA_ENABLED: true,
      PWA_OUTBOX: false,
      PWA_CALENDAR_CACHE: true,
    })
  })

  it('prefers the container PWA_* variables over the legacy ones', () => {
    expect(
      resolvePwaFlags({
        PWA_ENABLED: 'false',
        NEXT_PUBLIC_PWA_ENABLED: 'true',
      }).PWA_ENABLED
    ).toBe(false)
    expect(
      resolvePwaFlags({ PWA_ENABLED: ' ', NEXT_PUBLIC_PWA_ENABLED: 'true' })
        .PWA_ENABLED
    ).toBe(true)
  })
})
