/** Messages from the SOGo6-UI preload and from the setup page. */
import { app, ipcMain, net, Notification } from 'electron'
import { iconPath, state, strings, updateConfig } from './app-state'
import { checkInstance, toCount } from './instance-check'
import { IPC } from './ipc-channels'
import { setMailtoReady } from './mailto-handler'
import { isSetupSender, isTrustedSender } from './security'
import { normalizeServerUrl } from './server-url'
import { updateTrayTooltip } from './tray'
import {
  closeSetup,
  getMainWindow,
  getSetupError,
  openMain,
  restartMain,
  showMain,
} from './windows'

/**
 * Last count-based notification still shown. Desktop shells keep it (and
 * docks such as Ubuntu Dock count it) until it is closed, so it is closed
 * once the user is back in the window or has read mail.
 */
let shownNotification: Notification | null = null
let lastUnreadCount = 0

function closeNewMailNotification(): void {
  shownNotification?.close()
  shownNotification = null
}

/** Count-based notification, used by the UI when it has no SSE stream. */
function notifyNewMail(count: number): void {
  if (!count || !Notification.isSupported()) return
  const win = getMainWindow()
  if (win?.isVisible() && win.isFocused()) return
  const s = strings()
  const notification = new Notification({
    title: s.newMailTitle,
    body: s.newMailBody(count),
    icon: iconPath(),
  })
  notification.on('click', () => {
    closeNewMailNotification()
    openMain()
  })
  // One notification at a time: a newer one replaces the previous one.
  closeNewMailNotification()
  shownNotification = notification
  notification.show()
}

export function registerIpc(): void {
  ipcMain.on(IPC.setUnreadCount, (event, value: unknown) => {
    if (!isTrustedSender(event)) return
    const count = toCount(value)
    // macOS dock and Linux launchers (Unity API); Windows needs an overlay icon.
    app.setBadgeCount(count)
    updateTrayTooltip(count)
    if (count < lastUnreadCount) closeNewMailNotification()
    lastUnreadCount = count
  })

  app.on('browser-window-focus', () => closeNewMailNotification())

  ipcMain.on(IPC.notifyNewMail, (event, value: unknown) => {
    if (!isTrustedSender(event)) return
    notifyNewMail(toCount(value))
  })

  ipcMain.on(IPC.focusWindow, (event) => {
    if (!isTrustedSender(event)) return
    showMain()
  })

  ipcMain.on(IPC.mailtoReady, (event, ready: unknown) => {
    if (!isTrustedSender(event)) return
    setMailtoReady(event.sender, ready === true)
  })

  ipcMain.handle(IPC.setupInfo, (event) => {
    if (!isSetupSender(event)) return null
    return {
      locale: app.getLocale(),
      serverUrl: state.serverOrigin ?? state.config.serverUrl,
      error: getSetupError(),
    }
  })

  ipcMain.handle(IPC.setupRetry, (event) => {
    if (!isSetupSender(event) || !state.serverOrigin) return false
    closeSetup()
    restartMain()
    return true
  })

  ipcMain.handle(IPC.setupSubmit, async (event, raw: unknown) => {
    if (!isSetupSender(event)) return { ok: false, error: 'invalid' }
    const result = normalizeServerUrl(String(raw))
    if (!result.ok) return result

    const check = await checkInstance(result.origin, (url, init) =>
      net.fetch(url, init)
    )
    if (!check.ok) return check

    updateConfig({ serverUrl: result.origin })
    const changed = state.serverOrigin !== result.origin
    state.serverOrigin = result.origin
    state.apiOrigin = check.apiOrigin
    closeSetup()
    restartMain()
    if (changed) updateTrayTooltip(0)
    return { ok: true }
  })
}
