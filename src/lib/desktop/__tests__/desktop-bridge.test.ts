import { getDesktopBridge } from '@/lib/desktop/desktop-bridge'

afterEach(() => {
  delete window.sogoDesktop
})

describe('getDesktopBridge', () => {
  it('returns null in a regular browser', () => {
    expect(getDesktopBridge()).toBeNull()
  })

  it('returns the bridge exposed by the desktop client', () => {
    const bridge = {
      version: 1,
      platform: 'linux',
      setUnreadCount: jest.fn(),
      notifyNewMail: jest.fn(),
      onOpenMailto: jest.fn(),
    }
    window.sogoDesktop = bridge
    expect(getDesktopBridge()).toBe(bridge)
  })

  it('rejects an unknown version or a partial object', () => {
    window.sogoDesktop = { version: 2, setUnreadCount: jest.fn() }
    expect(getDesktopBridge()).toBeNull()
    window.sogoDesktop = { version: 1, setUnreadCount: jest.fn() }
    expect(getDesktopBridge()).toBeNull()
  })
})
