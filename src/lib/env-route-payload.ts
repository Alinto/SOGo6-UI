export interface EnvRoutePayload {
  REACT_APP_API_BASE_URL?: string
  REACT_APP_API_URL?: string
  NEXT_PUBLIC_ADMIN_DOMAINS: string
  SSE_ENABLED: boolean
  LOGIN_PREFILL_EMAIL: string
  LOGIN_PREFILL_PASSWORD: string
  PWA_ENABLED: boolean
  PWA_OUTBOX: boolean
  PWA_MAIL_CACHE: boolean
  PWA_BG_SYNC: boolean
  PWA_CALENDAR_CACHE: boolean
}

export type PwaFlags = Pick<
  EnvRoutePayload,
  | 'PWA_ENABLED'
  | 'PWA_OUTBOX'
  | 'PWA_MAIL_CACHE'
  | 'PWA_BG_SYNC'
  | 'PWA_CALENDAR_CACHE'
>

const defaultDevApiBaseUrl = 'http://127.0.0.1:5000/api/user/v1'

type EnvSource = Record<string, string | undefined>

function isExplicitlyOn(value: string | undefined): boolean {
  return value === 'true' || value === '1'
}

function isExplicitlyOff(value: string | undefined): boolean {
  return value === 'false' || value === '0'
}

/** Container variable `PWA_*`, else the legacy build-time `NEXT_PUBLIC_PWA_*`. */
function pwaVar(env: EnvSource, name: string): string | undefined {
  const value = env[`PWA_${name}`]?.trim()
  if (value) return value
  return env[`NEXT_PUBLIC_PWA_${name}`]?.trim() || undefined
}

/**
 * Offline / PWA flags read from the container environment on each call.
 * Master is off by default; outbox, mail cache and background sync follow it
 * unless explicitly off; the calendar cache is opt-in.
 */
export function resolvePwaFlags(env: EnvSource = process.env): PwaFlags {
  const enabled = isExplicitlyOn(pwaVar(env, 'ENABLED'))
  return {
    PWA_ENABLED: enabled,
    PWA_OUTBOX: enabled && !isExplicitlyOff(pwaVar(env, 'OUTBOX')),
    PWA_MAIL_CACHE: enabled && !isExplicitlyOff(pwaVar(env, 'MAIL_CACHE')),
    PWA_BG_SYNC: enabled && !isExplicitlyOff(pwaVar(env, 'BG_SYNC')),
    PWA_CALENDAR_CACHE:
      enabled && isExplicitlyOn(pwaVar(env, 'CALENDAR_CACHE')),
  }
}

/** Prefill is on in non-production, or in production when LOGIN_PREFILL_ENABLED=true. */
export function isLoginPrefillEnabled(env: EnvSource = process.env): boolean {
  if (isExplicitlyOn(env.LOGIN_PREFILL_ENABLED)) return true
  return env.NODE_ENV !== 'production'
}

/** Build the public JSON payload served by GET /env. */
export function buildEnvRoutePayload(
  env: EnvSource = process.env
): EnvRoutePayload {
  const loginPrefillEnabled = isLoginPrefillEnabled(env)

  const loginPrefillEmail =
    env.LOGIN_PREFILL_EMAIL?.trim() ||
    env.NEXT_PUBLIC_LOGIN_PREFILL_EMAIL?.trim() ||
    ''

  const loginPrefillPassword =
    env.LOGIN_PREFILL_PASSWORD ?? env.NEXT_PUBLIC_LOGIN_PREFILL_PASSWORD ?? ''

  const reactAppApiBaseUrl =
    env.REACT_APP_API_BASE_URL?.trim() ||
    (env.NODE_ENV === 'development' ? defaultDevApiBaseUrl : undefined)

  const sseEnabled =
    env.NODE_ENV === 'development'
      ? env.SSE_ENABLED === 'true'
      : env.SSE_ENABLED !== 'false'

  return {
    REACT_APP_API_BASE_URL: reactAppApiBaseUrl,
    REACT_APP_API_URL: env.REACT_APP_API_URL,
    NEXT_PUBLIC_ADMIN_DOMAINS:
      env.NEXT_PUBLIC_ADMIN_DOMAINS || 'admin.localhost',
    SSE_ENABLED: sseEnabled,
    LOGIN_PREFILL_EMAIL: loginPrefillEnabled ? loginPrefillEmail : '',
    LOGIN_PREFILL_PASSWORD: loginPrefillEnabled ? loginPrefillPassword : '',
    ...resolvePwaFlags(env),
  }
}
