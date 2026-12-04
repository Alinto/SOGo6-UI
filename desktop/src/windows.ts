/** The SOGo6-UI window and the local "server address" window. */
import { BrowserWindow, net } from 'electron'
import { join } from 'node:path'
import { iconPath, state } from './app-state'
import { isSameOrigin } from './server-url'
import { secureWebPreferences } from './web-preferences'

let mainWindow: BrowserWindow | null = null
let setupWindow: BrowserWindow | null = null
let setupError: string | null = null

export const getMainWindow = () => mainWindow
export const getSetupWindow = () => setupWindow
export const getSetupError = () => setupError

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 360,
    minHeight: 480,
    show: false,
    title: 'SOGo',
    icon: iconPath(),
    autoHideMenuBar: true,
    webPreferences: {
      ...secureWebPreferences,
      preload: join(__dirname, 'preload.js'),
      spellcheck: true,
    },
  })

  win.once('ready-to-show', () => win.show())

  win.on('close', (event) => {
    if (!state.quitting && state.config.closeToTray && state.hasTray) {
      event.preventDefault()
      win.hide()
    }
  })
  win.on('closed', () => {
    mainWindow = null
  })

  win.webContents.on(
    'did-fail-load',
    (_event, errorCode, _description, url, isMainFrame) => {
      // -3 (ERR_ABORTED) is a navigation replaced by another one.
      if (!isMainFrame || errorCode === -3 || !state.serverOrigin) return
      if (!isSameOrigin(url, state.serverOrigin)) return
      // No network at all is not a wrong address: say so, and retry once
      // the connection is back (setup page, "offline" mode).
      showSetup(net.isOnline() ? 'unreachable' : 'offline')
    }
  )

  return win
}

export function showMain(): void {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

/** Shows the SOGo6-UI window, creating it on the instance home page. */
export function openMain(): void {
  if (!state.serverOrigin) {
    showSetup(null)
    return
  }
  if (!mainWindow) {
    mainWindow = createMainWindow()
    void mainWindow.loadURL(`${state.serverOrigin}/`)
  }
  showMain()
}

/** Reloads the window on the instance home page (after a server change). */
export function restartMain(): void {
  if (mainWindow && state.serverOrigin) {
    void mainWindow.loadURL(`${state.serverOrigin}/`)
  }
  openMain()
}

export function showSetup(error: string | null): void {
  setupError = error
  if (error) mainWindow?.hide()
  if (setupWindow) {
    setupWindow.webContents.reload()
    setupWindow.show()
    setupWindow.focus()
    return
  }
  setupWindow = new BrowserWindow({
    width: 520,
    height: 620,
    resizable: false,
    show: false,
    title: 'SOGo',
    icon: iconPath(),
    autoHideMenuBar: true,
    webPreferences: {
      ...secureWebPreferences,
      preload: join(__dirname, 'preload-setup.js'),
    },
  })
  setupWindow.once('ready-to-show', () => setupWindow?.show())
  setupWindow.on('closed', () => {
    setupWindow = null
  })
  void setupWindow.loadFile(join(__dirname, 'setup', 'setup.html'))
}

export function closeSetup(): void {
  setupError = null
  setupWindow?.close()
}
