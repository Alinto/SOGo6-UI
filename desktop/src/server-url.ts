/** Hosts on which plain http is accepted (local development only). */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

export type ServerUrlResult =
  | { ok: true; origin: string }
  | { ok: false; error: 'empty' | 'invalid' | 'insecure' }

/**
 * Turns what the user typed ("webmail.example.com", "https://x/en/u/0") into
 * the origin of the SOGo6-UI instance. https is required, except on a local
 * development host.
 */
export function normalizeServerUrl(input: string): ServerUrlResult {
  const trimmed = input.trim()
  if (!trimmed) return { ok: false, error: 'empty' }

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`

  let url: URL
  try {
    url = new URL(withScheme)
  } catch {
    return { ok: false, error: 'invalid' }
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { ok: false, error: 'invalid' }
  }
  if (!url.hostname) return { ok: false, error: 'invalid' }
  if (url.protocol === 'http:' && !LOCAL_HOSTS.has(url.hostname)) {
    return { ok: false, error: 'insecure' }
  }

  return { ok: true, origin: url.origin }
}

/** Origin of `url`, or null when it does not parse. */
export function originOf(url: string): string | null {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

export function isSameOrigin(url: string, origin: string): boolean {
  return originOf(url) === origin
}

/** https, or plain http on a local development host. */
export function isSecureUrl(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url)
    return (
      protocol === 'https:' ||
      (protocol === 'http:' && LOCAL_HOSTS.has(hostname))
    )
  } catch {
    return false
  }
}

export function isHttpUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url)
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
}

/** Value of `--server-url=...` on the command line (development override). */
export function serverUrlFromArgv(argv: readonly string[]): string | null {
  const prefix = '--server-url='
  const arg = argv.find((a) => a.startsWith(prefix))
  return arg ? arg.slice(prefix.length) : null
}
