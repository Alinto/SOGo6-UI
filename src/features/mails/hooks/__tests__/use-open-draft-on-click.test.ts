import { act, renderHook } from '@testing-library/react'

const mockDispatch = jest.fn()
const mockTriggerGetEditMessage = jest.fn()
const mockToastError = jest.fn()

type MockDraft = {
  mailKey: string | null
  sourceMail?: { accountId: string; uids: string[] } | null
}

let mockComposeState: {
  openDraftIds: string[]
  drafts: Record<string, MockDraft>
}

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector({ mailCompose: mockComposeState }),
}))

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('sonner', () => ({
  toast: { error: (...args: unknown[]) => mockToastError(...args) },
}))

jest.mock('@/features/mails/store/mail-compose-slice', () => ({
  createDraft: jest.fn((payload) => ({ type: 'createDraft', payload })),
  setActiveDraft: jest.fn((id) => ({ type: 'setActiveDraft', payload: id })),
}))

jest.mock('@/features/mails/store/mail-compose-selectors', () => ({
  selectOpenDraftIds: (state: { mailCompose: { openDraftIds: string[] } }) =>
    state.mailCompose.openDraftIds,
  selectAllDrafts: (state: {
    mailCompose: { drafts: Record<string, unknown> }
  }) => state.mailCompose.drafts,
}))

jest.mock('@/features/mails/store/mails-api', () => ({
  useLazyGetEditMessageQuery: () => [mockTriggerGetEditMessage],
}))

jest.mock('@/features/mails/utils/mail-compose-from-api', () => ({
  apiDataToMailComposeDraft: jest.fn((_id, data) => data),
}))

jest.mock('@/lib/utils/create-client-id', () => ({
  createClientId: () => 'new-draft-id',
}))

import {
  createDraft,
  setActiveDraft,
} from '@/features/mails/store/mail-compose-slice'
import { useOpenDraftOnClick } from '../use-open-draft-on-click'

const openDraft = (
  open: ReturnType<typeof useOpenDraftOnClick>['openDraftIfNeeded'],
  mailId: string,
  accountId = '0'
) =>
  open({
    folderType: 'DRAFT',
    folderPath: 'Drafts',
    accountId,
    mailId,
  })

describe('useOpenDraftOnClick', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockComposeState = { openDraftIds: [], drafts: {} }
    mockTriggerGetEditMessage.mockResolvedValue({
      data: { subject: 'Draft', uid: 'copy-uid', key: 'tmp-key' },
    })
  })

  it('returns false for non-draft folders', async () => {
    const { result } = renderHook(() => useOpenDraftOnClick())

    let opened = false
    await act(async () => {
      opened = await result.current.openDraftIfNeeded({
        folderType: 'INBOX',
        folderPath: 'INBOX',
        accountId: '0',
        mailId: 'mail-42',
      })
    })

    expect(opened).toBe(false)
    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it('creates a new draft when none exists', async () => {
    const { result } = renderHook(() => useOpenDraftOnClick())

    await act(async () => {
      await openDraft(result.current.openDraftIfNeeded, 'mail-99')
    })

    expect(mockTriggerGetEditMessage).toHaveBeenCalledWith({
      folder: 'Drafts',
      mailId: 'mail-99',
      accountId: '0',
    })
    expect(createDraft).toHaveBeenCalled()
  })

  describe('OP#3241', () => {
    it('remembers the clicked message and its server copy on the new draft', async () => {
      const { result } = renderHook(() => useOpenDraftOnClick())

      await act(async () => {
        await openDraft(result.current.openDraftIfNeeded, 'mail-99')
      })

      expect(createDraft).toHaveBeenCalledWith({
        draftId: 'new-draft-id',
        initialData: expect.objectContaining({
          sourceMail: { accountId: '0', uids: ['mail-99', 'copy-uid'] },
        }),
      })
    })

    it.each([
      ['the clicked message', 'mail-42'],
      ['its server copy', 'copy-uid'],
    ])(
      'activates the open window when clicking %s again',
      async (_label, mailId) => {
        // The tmp_draft key never equals an IMAP UID.
        mockComposeState = {
          openDraftIds: ['draft-1'],
          drafts: {
            'draft-1': {
              mailKey: 'tmp-key',
              sourceMail: { accountId: '0', uids: ['mail-42', 'copy-uid'] },
            },
          },
        }
        const { result } = renderHook(() => useOpenDraftOnClick())

        let opened = false
        await act(async () => {
          opened = await openDraft(result.current.openDraftIfNeeded, mailId)
        })

        expect(opened).toBe(true)
        expect(setActiveDraft).toHaveBeenCalledWith('draft-1')
        expect(mockTriggerGetEditMessage).not.toHaveBeenCalled()
        expect(createDraft).not.toHaveBeenCalled()
      }
    )

    it('does not match a message of another account with the same UID', async () => {
      mockComposeState = {
        openDraftIds: ['draft-1'],
        drafts: {
          'draft-1': {
            mailKey: 'tmp-key',
            sourceMail: { accountId: '1', uids: ['mail-42'] },
          },
        },
      }
      const { result } = renderHook(() => useOpenDraftOnClick())

      await act(async () => {
        await openDraft(result.current.openDraftIfNeeded, 'mail-42', '0')
      })

      expect(setActiveDraft).not.toHaveBeenCalled()
      expect(mockTriggerGetEditMessage).toHaveBeenCalledTimes(1)
    })

    it('opens a single window on a double click', async () => {
      let resolveEdit: (value: unknown) => void = () => {}
      mockTriggerGetEditMessage.mockReturnValue(
        new Promise((resolve) => {
          resolveEdit = resolve
        })
      )
      const { result } = renderHook(() => useOpenDraftOnClick())

      let opened: boolean[] = []
      await act(async () => {
        const first = openDraft(result.current.openDraftIfNeeded, 'mail-99')
        const second = openDraft(result.current.openDraftIfNeeded, 'mail-99')
        resolveEdit({ data: { subject: 'Draft', uid: 'copy-uid' } })
        opened = await Promise.all([first, second])
      })

      // The second click is handled (no navigation) but opens nothing.
      expect(opened).toEqual([true, true])
      expect(mockTriggerGetEditMessage).toHaveBeenCalledTimes(1)
      expect(createDraft).toHaveBeenCalledTimes(1)
    })

    it('shows an error and opens no window when /edit fails', async () => {
      mockTriggerGetEditMessage.mockResolvedValue({
        error: { status: 500 },
        // RTK Query can still expose the data of a previous request.
        data: { subject: 'Stale', key: 'stale-key' },
      })
      const { result } = renderHook(() => useOpenDraftOnClick())

      let opened = false
      await act(async () => {
        opened = await openDraft(result.current.openDraftIfNeeded, 'mail-99')
      })

      expect(opened).toBe(true)
      expect(createDraft).not.toHaveBeenCalled()
      expect(mockToastError).toHaveBeenCalledWith(
        'mail_display.draft_open_error.string'
      )
    })

    it('lets the message be opened again once the failed request is over', async () => {
      mockTriggerGetEditMessage.mockResolvedValueOnce({
        error: { status: 500 },
      })
      const { result } = renderHook(() => useOpenDraftOnClick())

      await act(async () => {
        await openDraft(result.current.openDraftIfNeeded, 'mail-99')
      })
      await act(async () => {
        await openDraft(result.current.openDraftIfNeeded, 'mail-99')
      })

      expect(mockTriggerGetEditMessage).toHaveBeenCalledTimes(2)
      expect(createDraft).toHaveBeenCalledTimes(1)
    })
  })
})
