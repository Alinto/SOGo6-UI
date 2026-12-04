import NewMailNotifications from '@/features/mails/components/new-mail-notifications'
import { setNewMailNotificationPreferences } from '@/features/mails/utils/new-mail-notification-preferences'
import type { SSEMessage } from '@/lib/redux/sse/types'
import { act, render } from '@testing-library/react'

let mockEnabled = true
jest.mock('@/features/mails/hooks/use-new-mail-notifications-enabled', () => ({
  useNewMailNotificationsEnabled: () => mockEnabled,
}))

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

const mockPush = jest.fn()
jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

let sseHandler: ((message: SSEMessage) => void) | null = null
const mockUseSSESubscription = jest.fn(
  (_type: string, handler: (message: SSEMessage) => void, enabled = true) => {
    sseHandler = enabled ? handler : null
  }
)
jest.mock('@/lib/redux/sse/hooks/use-sse-subscription', () => ({
  useSSESubscription: (
    type: string,
    handler: (message: SSEMessage) => void,
    enabled?: boolean
  ) => mockUseSSESubscription(type, handler, enabled),
}))

class FakeNotification {
  static permission: NotificationPermission = 'granted'
  static instances: FakeNotification[] = []
  onclick: (() => void) | null = null
  close = jest.fn()
  constructor(
    public title: string,
    public options: NotificationOptions
  ) {
    FakeNotification.instances.push(this)
  }
}

function receive(data: unknown) {
  act(() => sseHandler?.({ type: 'mail:received', data, timestamp: 0 }))
}

const mail = {
  id: '42',
  subject: 'Hello',
  from: { name: 'Ann', email: 'ann@example.com' },
  preview: 'Hi',
}

let hasFocus: jest.SpyInstance

beforeEach(() => {
  mockEnabled = true
  window.localStorage.clear()
  sseHandler = null
  mockPush.mockReset()
  FakeNotification.permission = 'granted'
  FakeNotification.instances = []
  Object.defineProperty(window, 'Notification', {
    value: FakeNotification,
    configurable: true,
    writable: true,
  })
  hasFocus = jest.spyOn(document, 'hasFocus').mockReturnValue(false)
})

afterEach(() => {
  hasFocus.mockRestore()
  delete (window as { sogoDesktop?: unknown }).sogoDesktop
})

describe('NewMailNotifications', () => {
  it('notifies with the sender and subject when SOGo is in the background', () => {
    render(<NewMailNotifications />)
    receive(mail)

    expect(FakeNotification.instances).toHaveLength(1)
    const [notification] = FakeNotification.instances
    expect(notification.title).toBe('Ann')
    expect(notification.options).toMatchObject({
      body: 'Hello\nHi',
      tag: 'sogo-mail-42',
    })
  })

  it('stays quiet while the user is looking at SOGo', () => {
    hasFocus.mockReturnValue(true)
    render(<NewMailNotifications />)
    receive(mail)
    expect(FakeNotification.instances).toHaveLength(0)
  })

  it('stays quiet without the permission', () => {
    FakeNotification.permission = 'default'
    render(<NewMailNotifications />)
    receive(mail)
    expect(FakeNotification.instances).toHaveLength(0)
  })

  it('does not listen when the user turned notifications off', () => {
    mockEnabled = false
    render(<NewMailNotifications />)
    expect(mockUseSSESubscription).toHaveBeenLastCalledWith(
      'mail:received',
      expect.any(Function),
      false
    )
  })

  it('hides the content when asked', () => {
    setNewMailNotificationPreferences({ hideContent: true })
    render(<NewMailNotifications />)
    receive(mail)
    const [notification] = FakeNotification.instances
    expect(notification.title).toBe('sse.notification.hiddenTitle.string')
    expect(notification.options.body).toBe('sse.notification.hiddenBody.string')
  })

  it('opens the message and brings the desktop window up on click', () => {
    // Not implemented by the test environment.
    const focus = jest.spyOn(window, 'focus').mockImplementation(() => {})
    const focusWindow = jest.fn()
    window.sogoDesktop = {
      version: 1,
      platform: 'linux',
      setUnreadCount: jest.fn(),
      notifyNewMail: jest.fn(),
      onOpenMailto: jest.fn(),
      focusWindow,
    }
    render(<NewMailNotifications />)
    receive(mail)

    const [notification] = FakeNotification.instances
    act(() => notification.onclick?.())
    expect(notification.close).toHaveBeenCalled()
    expect(focusWindow).toHaveBeenCalled()
    expect(focus).toHaveBeenCalled()
    expect(mockPush).toHaveBeenCalledWith('/u/0/INBOX/42')
    focus.mockRestore()
  })
})
