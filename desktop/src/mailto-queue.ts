/**
 * A mailto link waiting for a page that can open the compose window.
 *
 * The SOGo6-UI page says it is ready (through the preload) once its desktop
 * integration listens for mailto links, which only happens when the user is
 * logged in. A link received earlier (first launch, login page, SSO round
 * trip) is kept until then instead of being lost. Only the last link is kept.
 */
export class MailtoQueue {
  private pending: string | null = null
  private readyId: number | null = null

  constructor(initial: string | null = null) {
    this.pending = initial
  }

  push(mailto: string): void {
    this.pending = mailto
  }

  /** `id` identifies the page (webContents id) that changed state. */
  setReady(id: number, ready: boolean): void {
    if (ready) this.readyId = id
    else if (this.readyId === id) this.readyId = null
  }

  isReady(id: number): boolean {
    return this.readyId === id
  }

  /** The pending link if page `id` is ready for it, and forgets it. */
  take(id: number): string | null {
    if (this.readyId !== id || this.pending === null) return null
    const mailto = this.pending
    this.pending = null
    return mailto
  }
}
