/**
 * What pages may do: permissions, IPC senders, new windows and navigation.
 * Only the SOGo6-UI origin is trusted; see navigation-policy.ts for the SSO
 * round trip.
 */
import {
  app,
  session,
  shell,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
  type WebContents,
} from 'electron'
import { iconPath, state } from './app-state'
import { isMailtoUrl } from './mailto'
import { handleMailto } from './mailto-handler'
import {
  decideNavigation,
  decideRedirect,
  type NavigationDecision,
} from './navigation-policy'
import { isHttpUrl, isSameOrigin } from './server-url'
import { secureWebPreferences } from './web-preferences'
import { getSetupWindow } from './windows'

/** Permissions the SOGo6-UI origin may get; everything else is refused. */
const ALLOWED_PERMISSIONS = new Set([
  'notifications',
  'clipboard-sanitized-write',
  'fullscreen',
])

/** Identity provider origins of the current SSO round trip. */
const authOrigins = new Set<string>()

const isServerUrl = (url: string) =>
  !!state.serverOrigin && isSameOrigin(url, state.serverOrigin)

/** Only the top frame of a page on the SOGo6-UI origin may use the bridge. */
export function isTrustedSender(
  event: IpcMainEvent | IpcMainInvokeEvent
): boolean {
  const frame = event.senderFrame
  return !!frame && frame === frame.top && isServerUrl(frame.url)
}

export function isSetupSender(event: IpcMainInvokeEvent): boolean {
  const setupWindow = getSetupWindow()
  return !!setupWindow && event.sender === setupWindow.webContents
}

export function setupPermissions(): void {
  const ses = session.defaultSession
  ses.setPermissionRequestHandler(
    (_contents, permission, callback, details) => {
      callback(
        isServerUrl(details.requestingUrl) &&
          ALLOWED_PERMISSIONS.has(permission)
      )
    }
  )
  // `requestingOrigin` is a URL ("http://localhost:3002/", with a trailing
  // slash), not an origin: compare parsed origins, not strings.
  ses.setPermissionCheckHandler((_contents, permission, requestingOrigin) => {
    return isServerUrl(requestingOrigin) && ALLOWED_PERMISSIONS.has(permission)
  })
}

function navigationContext() {
  return {
    serverOrigin: state.serverOrigin,
    apiOrigin: state.apiOrigin,
    authOrigins,
  }
}

/** Applies a decision to a navigation; returns true when it may go on. */
function apply(decision: NavigationDecision, url: string): boolean {
  switch (decision.action) {
    case 'allow':
      if (decision.authOrigin) authOrigins.add(decision.authOrigin)
      return true
    case 'mailto':
      handleMailto(url)
      return false
    case 'external':
      void shell.openExternal(url)
      return false
    default:
      return false
  }
}

function hardenContents(contents: WebContents): void {
  contents.on('will-attach-webview', (event) => event.preventDefault())

  contents.setWindowOpenHandler(({ url }) => {
    // Print preview and the standalone compose window stay in the app.
    if (url === '' || url === 'about:blank' || isServerUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          icon: iconPath(),
          autoHideMenuBar: true,
          webPreferences: { ...secureWebPreferences },
        },
      }
    }
    if (isMailtoUrl(url)) handleMailto(url)
    else if (isHttpUrl(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })

  contents.on('will-navigate', (event) => {
    if (!event.isMainFrame) return
    const decision = decideNavigation(
      event.url,
      event.initiator?.url ?? null,
      navigationContext()
    )
    if (!apply(decision, event.url)) event.preventDefault()
  })

  contents.on('will-redirect', (event) => {
    if (!event.isMainFrame) return
    const decision = decideRedirect(event.url, navigationContext())
    if (!apply(decision, event.url)) event.preventDefault()
  })

  // Back on SOGo6-UI: the SSO round trip is over.
  contents.on('did-navigate', (_event, url) => {
    if (isServerUrl(url)) authOrigins.clear()
  })
}

export function hardenWebContents(): void {
  app.on('web-contents-created', (_event, contents) => hardenContents(contents))
}
