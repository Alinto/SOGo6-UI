import DesktopIntegration, {
  UNREAD_POLL_MS,
} from '@/components/desktop-integration'
import type { ImapFolder } from '@/features/mails/mails-types'
import { createDraft } from '@/features/mails/store/mail-compose-slice'
import { useGetFoldersQuery } from '@/features/mails/store/mails-api'
import { plainTextToHtml } from '@/features/offline/share/plain-text-to-html'
import type { DesktopBridge } from '@/lib/desktop/desktop-bridge'
import { getSSEServiceInstance } from '@/lib/redux/sse/sse-api'
import { SSEConnectionState } from '@/lib/redux/sse/types'
import { act, render } from '@testing-library/react'
import { useSyncExternalStore } from 'react'

const mockDispatch = jest.fn()
jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
}))

jest.mock('@/lib/utils/create-client-id', () => ({
  createClientId: () => 'draft-1',
}))

jest.mock('@/features/mails/store/mails-api', () => ({
  useGetFoldersQuery: jest.fn(),
}))

let mockNotificationsEnabled = true
jest.mock('@/features/mails/hooks/use-new-mail-notifications-enabled', () => ({
  useNewMailNotificationsEnabled: () => mockNotificationsEnabled,
}))

jest.mock('@/lib/redux/sse/sse-api', () => ({
  getSSEServiceInstance: jest.fn(),
}))

const mockedUseGetFoldersQuery = useGetFoldersQuery as jest.Mock

// Folder data behind the mocked query: setFolders re-renders subscribers,
// as an RTK Query cache update would.
let folders: ImapFolder[] | undefined
const listeners = new Set<() => void>()
function setFolders(next: ImapFolder[] | undefined) {
  folders = next
  act(() => listeners.forEach((listener) => listener()))
}
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function inbox(unseen: number): ImapFolder {
  return {
    name: 'INBOX',
    path: 'INBOX',
    type: 'INBOX',
    unseen_count: unseen,
    messages: 10,
    flags: [],
    delimiter: '/',
    readOnly: false,
    selectable: true,
  }
}

function createBridge() {
  let mailtoListener: ((mailto: string) => void) | null = null
  const unsubscribe = jest.fn()
  const bridge: DesktopBridge = {
    version: 1,
    platform: 'linux',
    setUnreadCount: jest.fn(),
    notifyNewMail: jest.fn(),
    onOpenMailto: jest.fn((callback) => {
      mailtoListener = callback
      return unsubscribe
    }),
  }
  return {
    bridge,
    unsubscribe,
    openMailto: (mailto: string) => mailtoListener?.(mailto),
  }
}

beforeEach(() => {
  folders = undefined
  mockNotificationsEnabled = true
  ;(getSSEServiceInstance as jest.Mock).mockReturnValue(null)
  mockDispatch.mockReset()
  mockedUseGetFoldersQuery.mockImplementation(
    (
      _arg: unknown,
      options: {
        skip?: boolean
        selectFromResult: (result: { data?: ImapFolder[] }) => unknown
      }
    ) => {
      const data = useSyncExternalStore(subscribe, () => folders)
      return options.selectFromResult({
        data: options.skip ? undefined : data,
      })
    }
  )
})

afterEach(() => {
  delete window.sogoDesktop
})

describe('DesktopIntegration', () => {
  it('does nothing in a regular browser', () => {
    const { container } = render(<DesktopIntegration />)
    expect(container).toBeEmptyDOMElement()
    expect(mockedUseGetFoldersQuery).toHaveBeenCalledWith(
      { accountId: '0' },
      expect.objectContaining({ skip: true })
    )
  })

  it('ignores an object that is not the expected bridge', () => {
    window.sogoDesktop = { version: 2 }
    render(<DesktopIntegration />)
    expect(mockedUseGetFoldersQuery).toHaveBeenCalledWith(
      { accountId: '0' },
      expect.objectContaining({ skip: true })
    )
  })

  it('reloads the folders on a timer in the desktop client', () => {
    const { bridge } = createBridge()
    window.sogoDesktop = bridge
    render(<DesktopIntegration />)
    expect(mockedUseGetFoldersQuery).toHaveBeenCalledWith(
      { accountId: '0' },
      expect.objectContaining({ skip: false, pollingInterval: UNREAD_POLL_MS })
    )
  })

  it('syncs the inbox unread count and notifies only on an increase', () => {
    const { bridge } = createBridge()
    window.sogoDesktop = bridge
    folders = [inbox(3)]
    render(<DesktopIntegration />)

    expect(bridge.setUnreadCount).toHaveBeenLastCalledWith(3)
    expect(bridge.notifyNewMail).not.toHaveBeenCalled()

    setFolders([inbox(5)])
    expect(bridge.setUnreadCount).toHaveBeenLastCalledWith(5)
    expect(bridge.notifyNewMail).toHaveBeenCalledWith(2)

    setFolders([inbox(1)])
    expect(bridge.setUnreadCount).toHaveBeenLastCalledWith(1)
    expect(bridge.notifyNewMail).toHaveBeenCalledTimes(1)
  })

  it('leaves new mail notifications to a live SSE stream', () => {
    const { bridge } = createBridge()
    window.sogoDesktop = bridge
    ;(getSSEServiceInstance as jest.Mock).mockReturnValue({
      getState: () => SSEConnectionState.CONNECTED,
    })
    folders = [inbox(3)]
    render(<DesktopIntegration />)

    setFolders([inbox(5)])
    expect(bridge.setUnreadCount).toHaveBeenLastCalledWith(5)
    expect(bridge.notifyNewMail).not.toHaveBeenCalled()
  })

  it('does not notify when the user turned notifications off', () => {
    const { bridge } = createBridge()
    window.sogoDesktop = bridge
    mockNotificationsEnabled = false
    folders = [inbox(3)]
    render(<DesktopIntegration />)

    setFolders([inbox(5)])
    expect(bridge.notifyNewMail).not.toHaveBeenCalled()
  })

  it('clears the badge and stops listening on unmount', () => {
    const { bridge, unsubscribe } = createBridge()
    window.sogoDesktop = bridge
    folders = [inbox(4)]
    const { unmount } = render(<DesktopIntegration />)

    unmount()
    expect(bridge.setUnreadCount).toHaveBeenLastCalledWith(0)
    expect(unsubscribe).toHaveBeenCalled()
  })

  it('opens a compose draft for a mailto from the OS', () => {
    const { bridge, openMailto } = createBridge()
    window.sogoDesktop = bridge
    render(<DesktopIntegration />)

    act(() => openMailto('mailto:a@b.c?subject=Hi%20there&body=Line%201'))

    expect(mockDispatch).toHaveBeenCalledWith(
      createDraft({
        draftId: 'draft-1',
        initialData: {
          to: [{ email: 'a@b.c' }],
          subject: 'Hi there',
          body: plainTextToHtml('Line 1'),
        },
      })
    )
  })
})
