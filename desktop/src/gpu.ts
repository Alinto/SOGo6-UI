/**
 * Whether the shell starts without GPU acceleration.
 *
 * Chromium's native Wayland backend draws a black window on some drivers
 * (seen with Electron 45 on GNOME/Wayland, Intel Arc). The page still renders
 * (a capture of it is correct), so it cannot be detected from inside the app.
 * A mail client does not need the GPU: in automatic mode it is turned off on
 * Wayland sessions. `hardwareAcceleration` in config.json, or the tray menu,
 * overrides that choice; `--disable-gpu` keeps working as in any Chromium.
 */
export interface GpuEnvironment {
  platform: NodeJS.Platform
  env: Record<string, string | undefined>
  argv: readonly string[]
}

export function isWaylandSession({ platform, env, argv }: GpuEnvironment) {
  if (platform !== 'linux') return false
  // Forced onto XWayland: the Wayland backend is not used.
  if (argv.includes('--ozone-platform=x11')) return false
  return env.XDG_SESSION_TYPE === 'wayland' || !!env.WAYLAND_DISPLAY
}

export function shouldDisableGpu(
  setting: boolean | null,
  environment: GpuEnvironment
): boolean {
  if (setting !== null) return !setting
  return isWaylandSession(environment)
}

/**
 * True when a crash of the GPU process should turn acceleration off for the
 * next launches (automatic mode only: an explicit choice is kept).
 */
export function isGpuCrash(
  details: { type: string; reason: string },
  setting: boolean | null
): boolean {
  return (
    setting === null &&
    details.type === 'GPU' &&
    details.reason !== 'clean-exit' &&
    details.reason !== 'killed'
  )
}
