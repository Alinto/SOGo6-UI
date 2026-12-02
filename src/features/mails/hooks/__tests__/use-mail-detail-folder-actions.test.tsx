import { act, renderHook } from '@testing-library/react'

const mockDispatch = jest.fn()
const mockTriggerGetEditMessage = jest.fn()
const mockToastError = jest.fn()

let mockComposeState: {
  openDraftIds: string[]
  drafts: Record<string, unknown>
} = { openDraftIds: [], drafts: {} }

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector({ mailCompose: mockComposeState }),
}))

jest.mock('sonner', () => ({
  toast: { error: (...args: unknown[]) => mockToastError(...args) },
}))

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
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
  createClientId: () => 'draft-from-detail',
}))

import { ActionId } from '@/features/mails/components/mail/types'
import {
  createDraft,
  setActiveDraft,
} from '@/features/mails/store/mail-compose-slice'
import { useMailDetailFolderActions } from '../use-mail-detail-folder-actions'

describe('useMailDetailFolderActions', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockComposeState = { openDraftIds: [], drafts: {} }
    mockTriggerGetEditMessage.mockResolvedValue({ data: { subject: 'Hello' } })
  })

  it('exposes edit action for draft folders', () => {
    const { result } = renderHook(() =>
      useMailDetailFolderActions({
        folderType: 'DRAFT',
        folder: 'Drafts',
        accountId: '0',
        mailId: 'mail-1',
        mail: { subject: 'Hello' } as never,
      })
    )

    expect(result.current.folderSpecificActions).toHaveLength(1)
    expect(result.current.folderSpecificActions[0]?.id).toBe(
      ActionId.EDIT_DRAFT
    )
    expect(result.current.hideReplyActions).toBe(true)
  })

  it('exposes use-template action for template folders', () => {
    const { result } = renderHook(() =>
      useMailDetailFolderActions({
        folderType: 'TEMPLATE',
        folder: 'Templates',
        accountId: '0',
        mailId: 'mail-1',
      })
    )

    expect(result.current.folderSpecificActions[0]?.id).toBe(
      ActionId.USE_TEMPLATE
    )
    expect(result.current.hideReplyActions).toBe(true)
  })

  it('creates draft when edit action is handled', async () => {
    const { result } = renderHook(() =>
      useMailDetailFolderActions({
        folderType: 'DRAFT',
        folder: 'Drafts',
        accountId: '0',
        mailId: 'mail-1',
        mail: { subject: 'Hello' } as never,
      })
    )

    const action = result.current.folderSpecificActions[0]!

    await act(async () => {
      result.current.handleFolderSpecificAction(action)
    })

    expect(mockTriggerGetEditMessage).toHaveBeenCalled()
    expect(createDraft).toHaveBeenCalled()
  })

  it('creates a draft from the loaded template without calling /edit (OP#3238)', async () => {
    const template = {
      subject: 'Template',
      key: 'server-key',
      attachments: [{ filename: 'a.pdf' }],
    }
    const { result } = renderHook(() =>
      useMailDetailFolderActions({
        folderType: 'TEMPLATE',
        folder: 'Templates',
        accountId: '0',
        mailId: 'tpl-1',
        mail: template as never,
      })
    )

    await act(async () => {
      result.current.handleFolderSpecificAction(
        result.current.folderSpecificActions[0]!
      )
    })

    expect(mockTriggerGetEditMessage).not.toHaveBeenCalled()
    expect(createDraft).toHaveBeenCalledWith({
      draftId: 'draft-from-detail',
      initialData: expect.objectContaining({
        subject: 'Template',
        mailKey: null,
        attachments: [],
      }),
    })
  })

  it('never calls /edit outside a draft folder (OP#3238)', async () => {
    const { result } = renderHook(() =>
      useMailDetailFolderActions({
        folderType: 'INBOX' as never,
        folder: 'INBOX',
        accountId: '0',
        mailId: 'mail-1',
        mail: { subject: 'Hello' } as never,
      })
    )

    await act(async () => {
      result.current.handleFolderSpecificAction({
        id: ActionId.EDIT_DRAFT,
        icon: null,
      } as never)
    })

    expect(mockTriggerGetEditMessage).not.toHaveBeenCalled()
    expect(createDraft).not.toHaveBeenCalled()
  })

  describe('edit draft (OP#3241)', () => {
    const renderDraftActions = () =>
      renderHook(() =>
        useMailDetailFolderActions({
          folderType: 'DRAFT',
          folder: 'Drafts',
          accountId: '0',
          mailId: 'mail-1',
          mail: { subject: 'Hello' } as never,
        })
      )

    it('activates the window already editing this message', async () => {
      mockComposeState = {
        openDraftIds: ['draft-1'],
        drafts: {
          'draft-1': {
            mailKey: 'tmp-key',
            sourceMail: { accountId: '0', uids: ['mail-1', 'copy-uid'] },
          },
        },
      }
      const { result } = renderDraftActions()

      await act(async () => {
        result.current.handleFolderSpecificAction(
          result.current.folderSpecificActions[0]!
        )
      })

      expect(setActiveDraft).toHaveBeenCalledWith('draft-1')
      expect(mockTriggerGetEditMessage).not.toHaveBeenCalled()
      expect(createDraft).not.toHaveBeenCalled()
    })

    it('opens a single window when the action is triggered twice', async () => {
      let resolveEdit: (value: unknown) => void = () => {}
      mockTriggerGetEditMessage.mockReturnValue(
        new Promise((resolve) => {
          resolveEdit = resolve
        })
      )
      const { result } = renderDraftActions()
      const action = result.current.folderSpecificActions[0]!

      await act(async () => {
        result.current.handleFolderSpecificAction(action)
        result.current.handleFolderSpecificAction(action)
      })
      await act(async () => {
        resolveEdit({ data: { subject: 'Hello', uid: 'copy-uid' } })
      })

      expect(mockTriggerGetEditMessage).toHaveBeenCalledTimes(1)
      expect(createDraft).toHaveBeenCalledTimes(1)
      expect(createDraft).toHaveBeenCalledWith({
        draftId: 'draft-from-detail',
        initialData: expect.objectContaining({
          sourceMail: { accountId: '0', uids: ['mail-1', 'copy-uid'] },
        }),
      })
    })

    it('shows an error and opens no window when /edit fails', async () => {
      mockTriggerGetEditMessage.mockResolvedValue({ error: { status: 500 } })
      const { result } = renderDraftActions()

      await act(async () => {
        result.current.handleFolderSpecificAction(
          result.current.folderSpecificActions[0]!
        )
      })

      expect(createDraft).not.toHaveBeenCalled()
      expect(mockToastError).toHaveBeenCalledWith(
        'mail_display.draft_open_error.string'
      )
    })
  })
})
