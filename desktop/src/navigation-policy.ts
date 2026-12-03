import { isMailtoUrl } from './mailto'
import { isHttpUrl, isSecureUrl, originOf } from './server-url'

/**
 * Where a page of the shell may go. Off the SOGo6-UI origin, only the SSO
 * round trip stays in the app: the identity provider pages, then the API
 * callback that sends the user back. Any other page opens in the browser,
 * where the user sees its address.
 */
export interface NavigationContext {
  serverOrigin: string | null
  /** Origin of the SOGo API (REACT_APP_API_BASE_URL), which hosts the SSO callback. */
  apiOrigin: string | null
  /** Identity provider origins seen during the current SSO round trip. */
  authOrigins: ReadonlySet<string>
}

export type NavigationDecision =
  | { action: 'allow'; authOrigin?: string }
  | { action: 'mailto' }
  | { action: 'external' }
  | { action: 'deny' }

function isKnownOrigin(origin: string, ctx: NavigationContext): boolean {
  return (
    origin === ctx.serverOrigin ||
    origin === ctx.apiOrigin ||
    ctx.authOrigins.has(origin)
  )
}

/**
 * Main-frame navigation started by a page (`will-navigate`).
 * `initiatorUrl` is the URL of the frame that started it, when known.
 */
export function decideNavigation(
  url: string,
  initiatorUrl: string | null,
  ctx: NavigationContext
): NavigationDecision {
  if (isMailtoUrl(url)) return { action: 'mailto' }
  const origin = originOf(url)
  if (!origin || !isHttpUrl(url)) return { action: 'deny' }
  if (isKnownOrigin(origin, ctx)) return { action: 'allow' }
  if (!isSecureUrl(url)) return { action: 'external' }
  // SOGo6-UI leaves its origin in the main frame only to start an SSO
  // login (or logout) on the identity provider: trust that origin.
  if (
    ctx.serverOrigin &&
    initiatorUrl &&
    originOf(initiatorUrl) === ctx.serverOrigin
  ) {
    return { action: 'allow', authOrigin: origin }
  }
  return { action: 'external' }
}

/**
 * Server redirect of a navigation that was allowed (`will-redirect`): an
 * identity provider may hop to another of its hosts (federation), then to
 * the API callback and back to SOGo6-UI. Only secure targets are followed.
 */
export function decideRedirect(
  url: string,
  ctx: NavigationContext
): NavigationDecision {
  const origin = originOf(url)
  if (!origin || !isHttpUrl(url)) return { action: 'deny' }
  if (isKnownOrigin(origin, ctx)) return { action: 'allow' }
  if (!isSecureUrl(url)) return { action: 'deny' }
  return { action: 'allow', authOrigin: origin }
}
