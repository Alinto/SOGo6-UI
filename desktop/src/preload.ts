/**
 * Preload of the SOGo6-UI window. Runs sandboxed with context isolation and
 * exposes a minimal, versioned API as `window.sogoDesktop`. The main process
 * checks the origin of every message, so pages from other origins (an SSO
 * provider) get the object but cannot use it.
 */
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'

// Channel names are inlined: a sandboxed preload cannot require local modules.
const SET_UNREAD_COUNT = 'desktop:set-unread-count'
const NOTIFY_NEW_MAIL = 'desktop:notify-new-mail'
const FOCUS_WINDOW = 'desktop:focus-window'
const OPEN_MAILTO = 'desktop:open-mailto'
const MAILTO_READY = 'desktop:mailto-ready'

function toCount(value: unknown): number {
  const n = Math.floor(Number(value))
  return Number.isFinite(n) && n > 0 ? Math.min(n, 99999) : 0
}

let mailtoListeners = 0

contextBridge.exposeInMainWorld('sogoDesktop', {
  version: 1,
  platform: process.platform,
  setUnreadCount(count: number): void {
    ipcRenderer.send(SET_UNREAD_COUNT, toCount(count))
  },
  notifyNewMail(count: number): void {
    ipcRenderer.send(NOTIFY_NEW_MAIL, toCount(count))
  },
  focusWindow(): void {
    ipcRenderer.send(FOCUS_WINDOW)
  },
  /**
   * The first listener tells the main process that the page can open the
   * compose window: a mailto link received earlier (e.g. before login) is
   * delivered then.
   */
  onOpenMailto(callback: (mailto: string) => void): () => void {
    const listener = (_event: IpcRendererEvent, mailto: unknown) => {
      if (typeof mailto === 'string') callback(mailto)
    }
    ipcRenderer.on(OPEN_MAILTO, listener)
    if (++mailtoListeners === 1) ipcRenderer.send(MAILTO_READY, true)
    let subscribed = true
    return () => {
      if (!subscribed) return
      subscribed = false
      ipcRenderer.removeListener(OPEN_MAILTO, listener)
      if (--mailtoListeners === 0) ipcRenderer.send(MAILTO_READY, false)
    }
  },
})
