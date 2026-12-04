/**
 * PWA / offline feature flags, read from GET /env (container `PWA_*`
 * variables, see `resolvePwaFlags`), so one image serves both modes.
 *
 * Everything is off until /env is loaded: callers run under `EnvGate`, or
 * must wait for /env themselves (see `pwaEnabledSetting`).
 */
import { getCachedEnvVars, type EnvVariables } from '@/lib/env-service'

/**
 * Master flag as served by /env: `null` while /env is not loaded, or when the
 * payload predates the PWA fields (old worker cache, mock fallback). Use it
 * where "unknown" must not be read as "off", e.g. before unregistering.
 */
export function pwaEnabledSetting(
  env: EnvVariables | null = getCachedEnvVars()
): boolean | null {
  const value = env?.PWA_ENABLED
  return typeof value === 'boolean' ? value : null
}

export function isPwaEnabled(): boolean {
  return pwaEnabledSetting() === true
}

export function isPwaOutboxEnabled(): boolean {
  return isPwaEnabled() && getCachedEnvVars()?.PWA_OUTBOX !== false
}

export function isPwaMailCacheEnabled(): boolean {
  return isPwaEnabled() && getCachedEnvVars()?.PWA_MAIL_CACHE !== false
}

export function isPwaBgSyncEnabled(): boolean {
  return isPwaEnabled() && getCachedEnvVars()?.PWA_BG_SYNC !== false
}

/** Opt-in: calendar cache stays off unless explicitly enabled. */
export function isPwaCalendarCacheEnabled(): boolean {
  return isPwaEnabled() && getCachedEnvVars()?.PWA_CALENDAR_CACHE === true
}
