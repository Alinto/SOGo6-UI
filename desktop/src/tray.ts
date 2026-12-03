/** System tray icon: unread count in the tooltip, and the app menu. */
import { app, dialog, Menu, nativeImage, Tray } from 'electron'
import { iconPath, state, strings, updateConfig } from './app-state'
import { handleMailto } from './mailto-handler'
import { openMain, showSetup } from './windows'

let tray: Tray | null = null

export function updateTrayTooltip(count: number): void {
  const s = strings()
  tray?.setToolTip(count > 0 ? s.tooltipUnread(count) : s.tooltip)
}

async function toggleHardwareAcceleration(enabled: boolean): Promise<void> {
  updateConfig({ hardwareAcceleration: enabled })
  const s = strings()
  const { response } = await dialog.showMessageBox({
    type: 'info',
    title: 'SOGo',
    message: s.restartMessage,
    buttons: [s.restartNow, s.later],
    defaultId: 0,
    cancelId: 1,
  })
  if (response === 0) {
    state.quitting = true
    app.relaunch()
    app.quit()
  }
}

export function createTray(): void {
  const s = strings()
  try {
    const image = nativeImage
      .createFromPath(iconPath())
      .resize({ width: 22, height: 22 })
    tray = new Tray(image)
  } catch {
    // No system tray (e.g. GNOME without the AppIndicator extension).
    tray = null
    return
  }
  state.hasTray = true
  updateTrayTooltip(0)
  tray.on('click', () => openMain())
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: s.open, click: () => openMain() },
      { label: s.newMessage, click: () => handleMailto('mailto:') },
      { type: 'separator' },
      {
        label: s.setDefaultMailClient,
        click: () => app.setAsDefaultProtocolClient('mailto'),
        // Registering the dev binary would hijack the system handler.
        visible: app.isPackaged,
      },
      { label: s.changeServer, click: () => showSetup(null) },
      {
        label: s.hardwareAcceleration,
        type: 'checkbox',
        checked: !state.gpuDisabled,
        click: (item) => void toggleHardwareAcceleration(item.checked),
      },
      { type: 'separator' },
      {
        label: s.quit,
        click: () => {
          state.quitting = true
          app.quit()
        },
      },
    ])
  )
}
