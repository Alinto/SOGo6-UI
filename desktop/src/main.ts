/**
 * SOGo6 desktop client (POC): an Electron shell that loads a deployed
 * SOGo6-UI instance and adds what a browser tab cannot do (tray, unread
 * badge, system notifications, mailto: handler, single instance).
 *
 * The web UI is not bundled: the shell always runs the version served by the
 * SOGo server, so it can never drift from the API.
 *
 * Modules: windows.ts (windows), tray.ts (tray icon and menu), security.ts
 * (permissions, navigation), ipc.ts (bridge with the page), mailto-handler.ts.
 */
import { app, net } from 'electron'
import { configFile, state, updateConfig } from './app-state'
import { loadConfig } from './config'
import { isGpuCrash, shouldDisableGpu } from './gpu'
import { checkInstance } from './instance-check'
import { registerIpc } from './ipc'
import { mailtoFromArgv } from './mailto'
import { handleMailto } from './mailto-handler'
import { hardenWebContents, setupPermissions } from './security'
import {
  allowInsecureServerFromArgv,
  normalizeServerUrl,
  serverUrlFromArgv,
} from './server-url'
import { createTray } from './tray'
import { openMain } from './windows'

const APP_ID = 'eu.alinto.sogo6.desktop'

function resolveServerOrigin(): string | null {
  const override = serverUrlFromArgv(process.argv)
  if (override) {
    const result = normalizeServerUrl(override, {
      allowInsecure: allowInsecureServerFromArgv(process.argv),
    })
    if (result.ok) return result.origin
    console.error(`Ignoring invalid --server-url: ${override}`)
  }
  return state.config.serverUrl
}

/** Must run before `ready`: GPU acceleration cannot change afterwards. */
function configureGpu(): void {
  state.gpuDisabled = shouldDisableGpu(state.config.hardwareAcceleration, {
    platform: process.platform,
    env: process.env,
    argv: process.argv,
  })
  if (state.gpuDisabled) app.disableHardwareAcceleration()

  app.on('child-process-gone', (_event, details) => {
    if (isGpuCrash(details, state.config.hardwareAcceleration)) {
      // Chromium falls back to software for this run; start without the
      // GPU next time instead of crashing again.
      updateConfig({ hardwareAcceleration: false })
    }
  })
}

/** Reads the API origin (SSO callback) from the instance, in the background. */
function loadInstanceInfo(): void {
  const origin = state.serverOrigin
  if (!origin) return
  void checkInstance(origin, (url, init) => net.fetch(url, init)).then(
    (result) => {
      if (result.ok && state.serverOrigin === origin) {
        state.apiOrigin = result.apiOrigin
      }
    }
  )
}

/**
 * A plain http server outside localhost is not a secure context: Chromium
 * would hide the Notification and service worker APIs from SOGo6-UI.
 * Must run before `ready`.
 */
function treatInsecureServerAsSecure(origin: string | null): void {
  if (!origin?.startsWith('http:')) return
  app.commandLine.appendSwitch(
    'unsafely-treat-insecure-origin-as-secure',
    origin
  )
}

function start(): void {
  state.config = loadConfig(configFile())
  const serverOrigin = resolveServerOrigin()
  treatInsecureServerAsSecure(serverOrigin)
  configureGpu()
  app.setAppUserModelId(APP_ID)

  app.on('second-instance', (_event, argv) => {
    const mailto = mailtoFromArgv(argv)
    if (mailto) handleMailto(mailto)
    else openMain()
  })

  // macOS delivers protocol launches here, before and after `ready`.
  app.on('open-url', (event, url) => {
    if (!/^mailto:/i.test(url)) return
    event.preventDefault()
    if (app.isReady()) handleMailto(url)
    else void app.whenReady().then(() => handleMailto(url))
  })

  app.on('before-quit', () => {
    state.quitting = true
    // Linux launchers keep the last count after the app is gone.
    app.setBadgeCount(0)
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })

  app.on('activate', () => openMain())

  hardenWebContents()

  void app.whenReady().then(() => {
    app.userAgentFallback = `${app.userAgentFallback} SOGo6Desktop/${app.getVersion()}`
    // A count left by a previous run (crash, kill) until the page sends one.
    app.setBadgeCount(0)
    state.serverOrigin = serverOrigin
    loadInstanceInfo()
    setupPermissions()
    registerIpc()
    createTray()
    // openMain shows the setup window when no server is configured. A
    // mailto from the command line waits in the queue (mailto-handler.ts).
    openMain()
  })
}

if (app.requestSingleInstanceLock()) {
  start()
} else {
  app.quit()
}
