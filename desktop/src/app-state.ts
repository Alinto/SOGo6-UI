/** State shared by the main-process modules. */
import { app } from 'electron'
import { join } from 'node:path'
import { DEFAULT_CONFIG, saveConfig, type DesktopConfig } from './config'
import { stringsFor } from './i18n'

export const state = {
  config: { ...DEFAULT_CONFIG } as DesktopConfig,
  /** Origin of the SOGo6-UI instance, null until configured. */
  serverOrigin: null as string | null,
  /** Origin of the SOGo API, read from the instance's `GET /env`. */
  apiOrigin: null as string | null,
  /** Whether this run started with GPU acceleration turned off. */
  gpuDisabled: false,
  /** False when the desktop has no system tray. */
  hasTray: false,
  quitting: false,
}

export const strings = () => stringsFor(app.getLocale())
export const iconPath = () => join(__dirname, 'icon.png')
export const configFile = () => join(app.getPath('userData'), 'config.json')

export function updateConfig(changes: Partial<DesktopConfig>): void {
  state.config = { ...state.config, ...changes }
  saveConfig(configFile(), state.config)
}
