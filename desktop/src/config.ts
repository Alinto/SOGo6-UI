import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { normalizeServerUrl } from './server-url'

export interface DesktopConfig {
  /** Origin of the SOGo6-UI instance, null until the user sets it. */
  serverUrl: string | null
  /** Closing the window hides it in the tray instead of quitting. */
  closeToTray: boolean
  /**
   * GPU rendering: true / false, or null to decide at startup (see gpu.ts).
   * Read before the app is ready: a change applies at the next launch.
   */
  hardwareAcceleration: boolean | null
}

export const DEFAULT_CONFIG: DesktopConfig = {
  serverUrl: null,
  closeToTray: true,
  hardwareAcceleration: null,
}

/** Keeps only valid values from a parsed config file. */
export function parseConfig(raw: unknown): DesktopConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CONFIG }
  const data = raw as Record<string, unknown>

  let serverUrl: string | null = null
  if (typeof data.serverUrl === 'string') {
    const result = normalizeServerUrl(data.serverUrl)
    if (result.ok) serverUrl = result.origin
  }

  return {
    serverUrl,
    closeToTray:
      typeof data.closeToTray === 'boolean'
        ? data.closeToTray
        : DEFAULT_CONFIG.closeToTray,
    hardwareAcceleration:
      typeof data.hardwareAcceleration === 'boolean'
        ? data.hardwareAcceleration
        : DEFAULT_CONFIG.hardwareAcceleration,
  }
}

export function loadConfig(file: string): DesktopConfig {
  try {
    return parseConfig(JSON.parse(readFileSync(file, 'utf8')))
  } catch {
    return { ...DEFAULT_CONFIG }
  }
}

export function saveConfig(file: string, config: DesktopConfig): void {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`, 'utf8')
}
