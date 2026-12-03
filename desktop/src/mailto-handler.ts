/**
 * Delivery of mailto links (protocol launch, second instance, links in
 * pages, tray) to the SOGo6-UI page, which opens the compose window without
 * reloading, so an open draft is kept. Links received before the page can
 * take them wait in a queue (see mailto-queue.ts).
 */
import type { WebContents } from 'electron'
import { state } from './app-state'
import { IPC } from './ipc-channels'
import { mailtoFromArgv } from './mailto'
import { MailtoQueue } from './mailto-queue'
import { getMainWindow, openMain, showMain, showSetup } from './windows'

const queue = new MailtoQueue(mailtoFromArgv(process.argv))
const tracked = new WeakSet<WebContents>()

/** Sends the pending link to the main window if its page is ready. */
export function flushMailto(): void {
  const contents = getMainWindow()?.webContents
  if (!contents || contents.isDestroyed()) return
  const mailto = queue.take(contents.id)
  if (!mailto) return
  contents.send(IPC.openMailto, mailto)
  showMain()
}

export function handleMailto(mailto: string): void {
  queue.push(mailto)
  if (!state.serverOrigin) {
    showSetup(null)
    return
  }
  openMain()
  flushMailto()
}

/** Called when a trusted page starts or stops listening for mailto links. */
export function setMailtoReady(contents: WebContents, ready: boolean): void {
  if (!tracked.has(contents)) {
    tracked.add(contents)
    // A new document has no listener until it says so.
    contents.on('did-start-navigation', (details) => {
      if (details.isMainFrame && !details.isSameDocument) {
        queue.setReady(contents.id, false)
      }
    })
  }
  queue.setReady(contents.id, ready)
  if (ready) flushMailto()
}
