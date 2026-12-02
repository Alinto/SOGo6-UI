import reducer, {
  createDraft,
  markDraftSaved,
  renameRecipients,
  setPendingInsert,
  updateMailKey,
  updateRecipients,
} from '../mail-compose-slice'

describe('mailComposeSlice', () => {
  describe('pendingInsert', () => {
    it('should have pendingInsert as null in initial state', () => {
      const state = reducer(undefined, { type: '@@INIT' })
      expect(state.pendingInsert).toBeNull()
    })

    it('should set pendingInsert when setPendingInsert is dispatched with a string', () => {
      const state = reducer(undefined, setPendingInsert('hello'))
      expect(state.pendingInsert).toBe('hello')
    })

    it('should reset pendingInsert to null when setPendingInsert(null) is dispatched', () => {
      const stateWithValue = reducer(undefined, setPendingInsert('hello'))
      const stateReset = reducer(stateWithValue, setPendingInsert(null))
      expect(stateReset.pendingInsert).toBeNull()
    })

    it('should set pendingInsert to an HTML string', () => {
      const html =
        '<a href="https://meet.jitsi.si/abc">https://meet.jitsi.si/abc</a>'
      const state = reducer(undefined, setPendingInsert(html))
      expect(state.pendingInsert).toBe(html)
    })
  })

  describe('renameRecipients', () => {
    const withRecipients = () => {
      let state = reducer(undefined, createDraft({ draftId: 'd1' }))
      state = reducer(
        state,
        updateRecipients({
          draftId: 'd1',
          field: 'to',
          recipients: [
            { email: 'Jean@example.com', name: 'Jean' },
            { email: 'bob@example.com', name: 'Bob' },
          ],
        })
      )
      state = reducer(
        state,
        updateRecipients({
          draftId: 'd1',
          field: 'cc',
          recipients: [{ email: 'jean@example.com' }],
        })
      )
      return reducer(state, markDraftSaved({ draftId: 'd1' }))
    }

    it('renames matching recipients in every field, ignoring case', () => {
      const state = reducer(
        withRecipients(),
        renameRecipients({
          emails: ['jean@example.com'],
          name: 'Jean Dupont',
        })
      )
      const draft = state.drafts.d1
      expect(draft.to).toEqual([
        { email: 'Jean@example.com', name: 'Jean Dupont' },
        { email: 'bob@example.com', name: 'Bob' },
      ])
      expect(draft.cc).toEqual([
        { email: 'jean@example.com', name: 'Jean Dupont' },
      ])
      expect(draft.isDirty).toBe(true)
    })

    it('drops the name when the contact has none', () => {
      const state = reducer(
        withRecipients(),
        renameRecipients({ emails: ['bob@example.com'], name: ' ' })
      )
      expect(state.drafts.d1.to[1]).toEqual({ email: 'bob@example.com' })
    })

    it('leaves drafts without a match untouched', () => {
      const before = withRecipients()
      const state = reducer(
        before,
        renameRecipients({ emails: ['other@example.com'], name: 'Other' })
      )
      expect(state.drafts.d1).toBe(before.drafts.d1)
    })
  })

  describe('createDraft markDirty', () => {
    it('creates a clean draft by default', () => {
      const state = reducer(undefined, createDraft({ draftId: 'd1' }))
      expect(state.drafts.d1?.isDirty).toBe(false)
    })

    it('flags a restored local draft as dirty so closing it saves it', () => {
      const state = reducer(
        undefined,
        createDraft({ draftId: 'd1', markDirty: true })
      )
      expect(state.drafts.d1?.isDirty).toBe(true)
    })
  })

  describe('sourceMail (OP#3241)', () => {
    const editedDraft = () =>
      reducer(
        undefined,
        createDraft({
          draftId: 'd1',
          initialData: {
            mailKey: 'tmp-key',
            sourceMail: { accountId: '0', uids: ['10', '11'] },
          },
        })
      )

    it('defaults to null for a new message', () => {
      const state = reducer(undefined, createDraft({ draftId: 'd1' }))
      expect(state.drafts.d1?.sourceMail).toBeNull()
    })

    it('records the UID of each saved copy of an edited draft', () => {
      let state = reducer(
        editedDraft(),
        updateMailKey({ draftId: 'd1', mailKey: 'tmp-key', mailUid: '12' })
      )
      state = reducer(
        state,
        updateMailKey({ draftId: 'd1', mailKey: 'tmp-key', mailUid: '12' })
      )
      expect(state.drafts.d1?.sourceMail?.uids).toEqual(['10', '11', '12'])
    })

    it('does not start tracking UIDs for a new message', () => {
      let state = reducer(undefined, createDraft({ draftId: 'd1' }))
      state = reducer(
        state,
        updateMailKey({ draftId: 'd1', mailKey: 'tmp-key', mailUid: '12' })
      )
      expect(state.drafts.d1?.mailKey).toBe('tmp-key')
      expect(state.drafts.d1?.sourceMail).toBeNull()
    })
  })
})
