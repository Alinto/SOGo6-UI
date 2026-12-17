import {
  selectAllDrafts,
  selectCanOpenNewDraft,
  selectOpenDraftIds,
} from '@/features/mails/store/mail-compose-selectors'
import {
  MAX_OPEN_DRAFTS,
  type MailComposeDraft,
  type MailComposeState,
} from '@/features/mails/store/mail-compose-slice'

type RootState = {
  mailCompose: MailComposeState
}

const createDraft = (
  overrides: Partial<MailComposeDraft> = {}
): MailComposeDraft => ({
  draftId: 'draft-1',
  to: [],
  cc: [],
  bcc: [],
  subject: 'Subject',
  body: '<p>Body</p>',
  attachments: [],
  priority: 'normal',
  requestReadReceipt: false,
  isDirty: false,
  createdAt: 1,
  updatedAt: 1,
  ...overrides,
})

const createState = (overrides: Partial<MailComposeState> = {}): RootState => ({
  mailCompose: {
    drafts: {
      'draft-1': createDraft(),
      'draft-2': createDraft({
        draftId: 'draft-2',
        subject: 'Second draft',
        createdAt: 2,
        updatedAt: 2,
      }),
    },
    activeDraftId: 'draft-1',
    openDraftIds: ['draft-1'],
    isSending: false,
    sendError: null,
    pendingInsert: null,
    ...overrides,
  },
})

describe('mail-compose-selectors', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should return all drafts', () => {
    const state = createState()

    expect(selectAllDrafts(state)).toEqual(state.mailCompose.drafts)
  })

  describe('open drafts', () => {
    it('should return open draft ids in order', () => {
      const state = createState({
        openDraftIds: ['draft-3', 'draft-1', 'draft-2'],
      })

      expect(selectOpenDraftIds(state)).toEqual([
        'draft-3',
        'draft-1',
        'draft-2',
      ])
    })

    it('should allow opening a new draft below the limit', () => {
      const state = createState({
        openDraftIds: ['draft-1', 'draft-2'],
      })

      expect(selectCanOpenNewDraft(state)).toBe(true)
    })

    it('should block opening a new draft at the limit', () => {
      const state = createState({
        openDraftIds: Array.from({ length: MAX_OPEN_DRAFTS }, (_, index) => {
          return `draft-${index + 1}`
        }),
      })

      expect(selectCanOpenNewDraft(state)).toBe(false)
    })
  })
})
