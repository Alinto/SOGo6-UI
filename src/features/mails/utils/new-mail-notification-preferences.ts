/**
 * New mail notification settings of this device (localStorage). Whether
 * notifications are on is the user preference SOGO_U_BROWSER_NOTIF (see
 * useNewMailNotificationsEnabled); the browser permission and the choice
 * to hide their content belong to each device.
 */
export interface NewMailNotificationPreferences {
  /** Do not show the sender, subject and preview. */
  hideContent: boolean
}

export const NEW_MAIL_NOTIFICATION_STORAGE_KEY = 'sogo.new-mail-notifications'

export const DEFAULT_NEW_MAIL_NOTIFICATION_PREFERENCES: NewMailNotificationPreferences =
  Object.freeze({ hideContent: false })

const listeners = new Set<() => void>()
let cachedRaw: string | null | undefined
let cached = DEFAULT_NEW_MAIL_NOTIFICATION_PREFERENCES

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(NEW_MAIL_NOTIFICATION_STORAGE_KEY)
  } catch {
    return null
  }
}

function parse(raw: string | null): NewMailNotificationPreferences {
  if (!raw) return DEFAULT_NEW_MAIL_NOTIFICATION_PREFERENCES
  try {
    const data = JSON.parse(raw) as Partial<NewMailNotificationPreferences>
    return {
      hideContent:
        typeof data.hideContent === 'boolean'
          ? data.hideContent
          : DEFAULT_NEW_MAIL_NOTIFICATION_PREFERENCES.hideContent,
    }
  } catch {
    return DEFAULT_NEW_MAIL_NOTIFICATION_PREFERENCES
  }
}

/** Current preferences; the same object until they change. */
export function getNewMailNotificationPreferences(): NewMailNotificationPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_NEW_MAIL_NOTIFICATION_PREFERENCES
  }
  const raw = readRaw()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cached = parse(raw)
  }
  return cached
}

export function setNewMailNotificationPreferences(
  changes: Partial<NewMailNotificationPreferences>
): void {
  const next = { ...getNewMailNotificationPreferences(), ...changes }
  const raw = JSON.stringify(next)
  try {
    window.localStorage.setItem(NEW_MAIL_NOTIFICATION_STORAGE_KEY, raw)
  } catch {
    // Storage unavailable (private mode): kept until the page is reloaded.
  }
  cachedRaw = raw
  cached = next
  listeners.forEach((listener) => listener())
}

/** For useSyncExternalStore; also follows changes made in other tabs. */
export function subscribeNewMailNotificationPreferences(
  listener: () => void
): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === NEW_MAIL_NOTIFICATION_STORAGE_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}
