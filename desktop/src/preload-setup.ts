/** Preload of the local "server address" page (file://, never remote). */
import { contextBridge, ipcRenderer } from 'electron'

// Channel names are inlined: a sandboxed preload cannot require local modules.
const SETUP_SUBMIT = 'setup:submit'
const SETUP_INFO = 'setup:info'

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
})
