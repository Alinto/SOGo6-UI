export type AnnouncementPriority = 'polite' | 'assertive'

type Listener = (message: string, priority: AnnouncementPriority) => void

const listeners = new Set<Listener>()

/**
 * Has a message read by screen readers, without showing it. `LiveAnnouncer`
 * must be mounted (it is, in the logged-in layout). Do not use it for what a
 * toast already says: toasts are read too.
 */
export function announce(
  message: string,
  priority: AnnouncementPriority = 'polite'
) {
  if (!message) return
  listeners.forEach((listener) => listener(message, priority))
}

export function subscribeToAnnouncements(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
