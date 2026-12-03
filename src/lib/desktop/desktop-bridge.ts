/**
 * API exposed by the SOGo6 desktop client (Electron, `desktop/src/preload.ts`)
 * as `window.sogoDesktop`. Absent in a regular browser.
 */
export interface DesktopBridge {
  version: 1
  platform: string
  /** Unread count shown on the dock / launcher badge and tray tooltip. */
  setUnreadCount(count: number): void
  /**
   * Count-based system notification, shown only when the window is not
   * focused. Fallback for when there is no SSE stream (see NewMailNotifications).
   */
  notifyNewMail(count: number): void
  /** Shows and focuses the window, even when hidden in the tray (absent from older shells). */
  focusWindow?(): void
  /** Called with a `mailto:` URL opened from the OS. Returns an unsubscribe. */
  onOpenMailto(callback: (mailto: string) => void): () => void
}

declare global {
  interface Window {
    sogoDesktop?: unknown
  }
}

function isDesktopBridge(value: unknown): value is DesktopBridge {
  if (!value || typeof value !== 'object') return false
  const bridge = value as Partial<DesktopBridge>
  return (
    bridge.version === 1 &&
    typeof bridge.setUnreadCount === 'function' &&
    typeof bridge.notifyNewMail === 'function' &&
    typeof bridge.onOpenMailto === 'function'
  )
}

/** The desktop bridge when running in the desktop client, otherwise null. */
export function getDesktopBridge(): DesktopBridge | null {
  if (typeof window === 'undefined') return null
  return isDesktopBridge(window.sogoDesktop) ? window.sogoDesktop : null
}
