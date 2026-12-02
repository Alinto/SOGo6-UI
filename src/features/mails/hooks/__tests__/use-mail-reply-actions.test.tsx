import '@testing-library/jest-dom'
import { renderHook, waitFor } from '@testing-library/react'

import { ActionId } from '@/features/mails/components/mail/types'
import type { ImapMessages } from '@/features/mails/mails-types'

const mockDispatch = jest.fn()
const mockTriggerGetEditMessage = jest.fn()
const mockTriggerGetReplyMessage = jest.fn()
const mockCreateDraft = jest.fn((payload: unknown) => ({
  type: 'mailCompose/createDraft',
  payload,
}))
const mockApiDataToMailComposeDraft = jest.fn()
const mockBuildForwardedBody = jest.fn(
  (..._args: unknown[]) => '<div>forwarded</div>'
)
const mockBuildQuotedReplyBody = jest.fn(
  (..._args: unknown[]) => '<div>quoted</div>'
)

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: jest.fn(() => mockDispatch),
}))

jest.mock('@/features/mails/store', () => ({
  createDraft: (payload: unknown) => mockCreateDraft(payload),
  useLazyGetEditMessageQuery: jest.fn(() => [mockTriggerGetEditMessage]),
  useLazyGetReplyMessageQuery: jest.fn(() => [mockTriggerGetReplyMessage]),
}))

jest.mock('@/features/mails/utils/mail-compose-from-api', () => {
  const actual = jest.requireActual(
    '@/features/mails/utils/mail-compose-from-api'
  )
  return {
    apiDataToMailComposeDraft: (...args: unknown[]) =>
      mockApiDataToMailComposeDraft(...args),
    buildForwardedBody: (...args: unknown[]) => mockBuildForwardedBody(...args),
    buildQuotedReplyBody: (...args: unknown[]) =>
      mockBuildQuotedReplyBody(...args),
    buildReplyRecipients: actual.buildReplyRecipients,
    replySubject: actual.replySubject,
  }
})

jest.mock('@/features/user-profile', () => ({
  useProfile: () => ({
    allMailboxes: [
      {
        id: '0',
        identities: [{ mail: 'bob@example.com', isDefault: true }],
      },
    ],
    user: { email: 'bob@example.com' },
  }),
}))

const mockToastError = jest.fn()
jest.mock('sonner', () => ({
  toast: { error: (...args: unknown[]) => mockToastError(...args) },
}))

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))

import { useMailReplyActions } from '../use-mail-reply-actions'

const mockMail: ImapMessages = {
  id: '1',
  uid: '1',
  attachments: { count: 0, parts: [] },
  size: 0,
  seen: true,
  answered: false,
  deleted: false,
  date: '2026-01-01T00:00:00Z',
  subject: 'Hello',
  from: { name: 'Alice', email: 'alice@example.com' },
  to: [{ name: 'Bob', email: 'bob@example.com' }],
  cc: [],
  body: '<p>Hi</p>',
}

describe('useMailReplyActions', () => {
  beforeEach(() => {
    mockTriggerGetEditMessage.mockResolvedValue({
      data: { subject: 'Fwd: Hello' },
    })
    mockTriggerGetReplyMessage.mockResolvedValue({
      data: { subject: 'Re: Hello' },
    })
    mockApiDataToMailComposeDraft.mockReturnValue({
      draftId: 'draft-1',
      to: [{ email: 'alice@example.com' }],
      cc: [{ email: 'cc@example.com' }],
      bcc: [],
      subject: 'Re: Hello',
      body: '<p>Hi</p>',
      attachments: [],
    })
  })

  describe('rightActions', () => {
    it('returns reply, reply-all and forward actions in order', () => {
      const { result } = renderHook(() => useMailReplyActions({}))

      expect(result.current.rightActions.map((action) => action.id)).toEqual([
        ActionId.REPLY,
        ActionId.REPLY_ALL,
        ActionId.FORWARD,
      ])
    })
  })

  describe('handleMailAction guard clauses', () => {
    it('does nothing when mail is missing', () => {
      const { result } = renderHook(() =>
        useMailReplyActions({ mailId: '1', folder: 'INBOX' })
      )

      result.current.handleMailAction(0, { id: ActionId.REPLY, icon: null })

      expect(mockTriggerGetReplyMessage).not.toHaveBeenCalled()
      expect(mockDispatch).not.toHaveBeenCalled()
    })

    it('does nothing when mailId is missing', () => {
      const { result } = renderHook(() =>
        useMailReplyActions({ mail: mockMail, folder: 'INBOX' })
      )

      result.current.handleMailAction(0, { id: ActionId.REPLY, icon: null })

      expect(mockTriggerGetReplyMessage).not.toHaveBeenCalled()
      expect(mockDispatch).not.toHaveBeenCalled()
    })

    it('does nothing when folder is missing', () => {
      const { result } = renderHook(() =>
        useMailReplyActions({ mail: mockMail, mailId: '1' })
      )

      result.current.handleMailAction(0, { id: ActionId.REPLY, icon: null })

      expect(mockTriggerGetReplyMessage).not.toHaveBeenCalled()
      expect(mockDispatch).not.toHaveBeenCalled()
    })

    it('does nothing for an unrelated action id', () => {
      const { result } = renderHook(() =>
        useMailReplyActions({ mail: mockMail, mailId: '1', folder: 'INBOX' })
      )

      result.current.handleMailAction(0, { id: ActionId.GO_BACK, icon: null })

      expect(mockTriggerGetEditMessage).not.toHaveBeenCalled()
      expect(mockTriggerGetReplyMessage).not.toHaveBeenCalled()
      expect(mockDispatch).not.toHaveBeenCalled()
    })
  })

  describe('forward action', () => {
    it('builds the draft from the loaded mail without calling /edit (OP#3238)', () => {
      const { result } = renderHook(() =>
        useMailReplyActions({
          mail: mockMail,
          mailId: '1',
          folder: 'INBOX',
          accountId: '0',
        })
      )

      result.current.handleMailAction(0, { id: ActionId.FORWARD, icon: null })

      expect(mockTriggerGetEditMessage).not.toHaveBeenCalled()
      expect(mockApiDataToMailComposeDraft).toHaveBeenCalledWith(
        expect.any(String),
        mockMail
      )
      expect(mockBuildForwardedBody).toHaveBeenCalledWith(mockMail, '<p>Hi</p>')
      expect(mockCreateDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          forwardOf: '1',
          initialData: expect.objectContaining({
            mailKey: null,
            to: [],
            cc: [],
            bcc: [],
            attachments: [],
            body: '<div>forwarded</div>',
          }),
        })
      )
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'mailCompose/createDraft',
        payload: expect.any(Object),
      })
    })
  })

  describe('reply action', () => {
    it('fetches the reply message and dispatches createDraft without cc/bcc', async () => {
      const { result } = renderHook(() =>
        useMailReplyActions({
          mail: mockMail,
          mailId: '1',
          folder: 'INBOX',
          accountId: '0',
        })
      )

      result.current.handleMailAction(0, { id: ActionId.REPLY, icon: null })

      await waitFor(() => expect(mockDispatch).toHaveBeenCalled())

      expect(mockTriggerGetReplyMessage).toHaveBeenCalledWith({
        folder: 'INBOX',
        mailId: '1',
        accountId: '0',
      })
      expect(mockBuildQuotedReplyBody).toHaveBeenCalled()
      expect(mockCreateDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          inReplyTo: '1',
          initialData: expect.objectContaining({
            // The sender, not the original recipients echoed by /reply.
            to: [{ email: 'alice@example.com', name: 'Alice' }],
            subject: 'Re: Hello',
            cc: [],
            bcc: [],
            body: '<div>quoted</div>',
          }),
        })
      )
    })
  })

  describe('reply-all action', () => {
    it('replies to the sender and every other recipient, without the user', async () => {
      const { result } = renderHook(() =>
        useMailReplyActions({
          mail: {
            ...mockMail,
            to: [
              { name: 'Bob', email: 'bob@example.com' },
              { name: 'Carol', email: 'carol@example.com' },
            ],
            cc: [
              { name: 'Dave', email: 'dave@example.com' },
              { name: 'Bob', email: 'BOB@example.com' },
            ],
          },
          mailId: '1',
          folder: 'INBOX',
          accountId: '0',
        })
      )

      result.current.handleMailAction(0, {
        id: ActionId.REPLY_ALL,
        icon: null,
      })

      await waitFor(() => expect(mockDispatch).toHaveBeenCalled())

      expect(mockCreateDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          inReplyTo: '1',
          initialData: expect.objectContaining({
            to: [
              { email: 'alice@example.com', name: 'Alice' },
              { email: 'carol@example.com', name: 'Carol' },
            ],
            cc: [{ email: 'dave@example.com', name: 'Dave' }],
            bcc: [],
          }),
        })
      )
    })
  })

  describe('original attachments (OP#3242)', () => {
    // /reply echoes the original message, attachments included, but the
    // reply draft it creates is empty: listing them would show files that
    // are never sent.
    const originalAttachment = {
      draftId: 'draft-1',
      name: 'document.pdf',
      size: 1024,
      type: 'application/pdf',
      uploadStatus: 'completed',
      uploadProgress: 100,
    }

    it.each([
      ['reply', ActionId.REPLY],
      ['reply all', ActionId.REPLY_ALL],
    ])('opens a %s without the original attachments', async (_label, id) => {
      mockApiDataToMailComposeDraft.mockReturnValue({
        draftId: 'draft-1',
        to: [],
        cc: [],
        bcc: [],
        subject: 'Hello',
        body: '<p>Hi</p>',
        attachments: [originalAttachment],
      })
      const { result } = renderHook(() =>
        useMailReplyActions({
          mail: mockMail,
          mailId: '1',
          folder: 'INBOX',
          accountId: '0',
        })
      )

      result.current.handleMailAction(0, { id, icon: null })

      await waitFor(() => expect(mockDispatch).toHaveBeenCalled())
      expect(mockCreateDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          inReplyTo: '1',
          initialData: expect.objectContaining({ attachments: [] }),
        })
      )
    })
  })

  describe('server failure', () => {
    it('shows an error and opens no draft when the reply cannot be prepared', async () => {
      mockTriggerGetReplyMessage.mockResolvedValueOnce({
        error: { status: 500 },
      })
      const { result } = renderHook(() =>
        useMailReplyActions({
          mail: mockMail,
          mailId: '1',
          folder: 'INBOX',
          accountId: '0',
        })
      )

      result.current.handleMailAction(0, { id: ActionId.REPLY, icon: null })

      await waitFor(() =>
        expect(mockToastError).toHaveBeenCalledWith(
          'mail_display.compose_load_error.string'
        )
      )
      expect(mockDispatch).not.toHaveBeenCalled()
    })
  })
})
