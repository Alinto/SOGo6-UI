/** Preload of the local "server address" page (file://, never remote). */
import { contextBridge, ipcRenderer } from 'electron'

// Channel names are inlined: a sandboxed preload cannot require local modules.
const SETUP_SUBMIT = 'setup:submit'
const SETUP_INFO = 'setup:info'
const SETUP_RETRY = 'setup:retry'

contextBridge.exposeInMainWorld('sogoSetup', {
  info(): Promise<{
    locale: string
    serverUrl: string | null
    error: string | null
  }> {
    return ipcRenderer.invoke(SETUP_INFO)
  },
  submit(url: string): Promise<{ ok: boolean; error?: string }> {
    return ipcRenderer.invoke(SETUP_SUBMIT, String(url))
  },
  /** Loads the configured server again (after an offline start). */
  retry(): Promise<boolean> {
    return ipcRenderer.invoke(SETUP_RETRY)
  },
})
