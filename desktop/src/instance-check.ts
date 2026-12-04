/** Clamps an unread count received over IPC to a sane integer. */
export function toCount(value: unknown): number {
  const n = Math.floor(Number(value))
  return Number.isFinite(n) && n > 0 ? Math.min(n, 99999) : 0
}

/**
 * True when `payload` looks like the body of SOGo6-UI's `GET /env`
 * (src/lib/env-route-payload.ts), whose boolean SSE_ENABLED is always sent.
 */
export function isSogoEnvPayload(payload: unknown): boolean {
  return (
    !!payload &&
    typeof payload === 'object' &&
    typeof (payload as Record<string, unknown>).SSE_ENABLED === 'boolean'
  )
}

/**
 * Origin of the SOGo API announced by `GET /env` (REACT_APP_API_BASE_URL,
 * absolute or relative to the UI), or null.
 */
export function apiOriginFromEnv(
  payload: unknown,
  origin: string
): string | null {
  if (!payload || typeof payload !== 'object') return null
  const base = (payload as Record<string, unknown>).REACT_APP_API_BASE_URL
  if (typeof base !== 'string' || !base.trim()) return null
  try {
    return new URL(base.trim(), origin).origin
  } catch {
    return null
  }
}

export type InstanceCheckError = 'unreachable' | 'not_sogo'

export type InstanceCheckResult =
  | { ok: true; apiOrigin: string | null }
  | { ok: false; error: InstanceCheckError }

type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<Response>

/** Checks that `origin` serves SOGo6-UI, using the given fetch. */
export async function checkInstance(
  origin: string,
  fetchFn: FetchFn,
  timeoutMs = 8000
): Promise<InstanceCheckResult> {
  let response: Response
  try {
    response = await fetchFn(new URL('/env', origin).toString(), {
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch {
    return { ok: false, error: 'unreachable' }
  }
  if (!response.ok) return { ok: false, error: 'not_sogo' }
  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    return { ok: false, error: 'not_sogo' }
  }
  if (!isSogoEnvPayload(payload)) return { ok: false, error: 'not_sogo' }
  return { ok: true, apiOrigin: apiOriginFromEnv(payload, origin) }
}
