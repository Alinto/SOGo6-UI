import {
  DEFAULT_NEW_MAIL_NOTIFICATION_PREFERENCES,
  getNewMailNotificationPreferences,
  NEW_MAIL_NOTIFICATION_STORAGE_KEY,
  setNewMailNotificationPreferences,
  subscribeNewMailNotificationPreferences,
} from '@/features/mails/utils/new-mail-notification-preferences'

beforeEach(() => {
  window.localStorage.clear()
})

describe('new mail notification preferences', () => {
  it('shows the content by default', () => {
    expect(getNewMailNotificationPreferences()).toEqual({ hideContent: false })
  })

  it('saves changes and notifies subscribers', () => {
    const listener = jest.fn()
    const unsubscribe = subscribeNewMailNotificationPreferences(listener)

    setNewMailNotificationPreferences({ hideContent: true })

    expect(listener).toHaveBeenCalledTimes(1)
    expect(getNewMailNotificationPreferences()).toEqual({ hideContent: true })
    expect(
      JSON.parse(
        window.localStorage.getItem(NEW_MAIL_NOTIFICATION_STORAGE_KEY) ?? ''
      )
    ).toEqual({ hideContent: true })
    unsubscribe()
  })

  it('returns the same object until the stored value changes', () => {
    setNewMailNotificationPreferences({ hideContent: true })
    const first = getNewMailNotificationPreferences()
    expect(getNewMailNotificationPreferences()).toBe(first)
  })

  it('ignores broken or partial stored values', () => {
    window.localStorage.setItem(NEW_MAIL_NOTIFICATION_STORAGE_KEY, '{oops')
    expect(getNewMailNotificationPreferences()).toEqual(
      DEFAULT_NEW_MAIL_NOTIFICATION_PREFERENCES
    )
    window.localStorage.setItem(
      NEW_MAIL_NOTIFICATION_STORAGE_KEY,
      JSON.stringify({ hideContent: 'yes' })
    )
    expect(getNewMailNotificationPreferences()).toEqual(
      DEFAULT_NEW_MAIL_NOTIFICATION_PREFERENCES
    )
  })

  it('follows changes made in another tab', () => {
    const listener = jest.fn()
    const unsubscribe = subscribeNewMailNotificationPreferences(listener)
    window.dispatchEvent(
      new StorageEvent('storage', { key: NEW_MAIL_NOTIFICATION_STORAGE_KEY })
    )
    window.dispatchEvent(new StorageEvent('storage', { key: 'other' }))
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
  })
})
