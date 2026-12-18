// mail-compose-slice.ts
import type { Identity } from '@/features/user-profile/profile-types'
import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { MailCryptoOptions } from '../crypto/crypto-types'

export const MAIL_PRIORITY_LOWEST = 5
export const MAIL_PRIORITY_LOW = 4
export const MAIL_PRIORITY_NORMAL = 3
export const MAIL_PRIORITY_HIGH = 2
export const MAIL_PRIORITY_HIGHEST = 1

export interface MailComposeAttachment {
  draftId: string
  name: string
  size: number
  type: string
  file?: File
  uploadProgress?: number
  uploadStatus?: 'pending' | 'uploading' | 'completed' | 'error'
  errorMessage?: string
}

export interface MailComposeRecipient {
  name?: string
  email: string
}

export interface MailComposeDraft {
  draftId: string
  mailKey: string | null
  to: MailComposeRecipient[]
  cc: MailComposeRecipient[]
  bcc: MailComposeRecipient[]
  subject: string
  body: string
  attachments: MailComposeAttachment[]
  inReplyTo?: string
  forwardOf?: string
  priority:
    | typeof MAIL_PRIORITY_LOWEST
    | typeof MAIL_PRIORITY_LOW
    | typeof MAIL_PRIORITY_NORMAL
    | typeof MAIL_PRIORITY_HIGH
    | typeof MAIL_PRIORITY_HIGHEST
  requestReadReceipt?: boolean
  isPlainText: boolean
  isDirty: boolean
  lastSaved?: number
  createdAt: number
  updatedAt: number
  selectedIdentity?: Identity
  selectedSignatureKey: string | null
  /** When set, this compose window edits an Outbox item; closing it must not drop the queue entry. */
  sourceOutboxId?: string | null
  /**
   * Set when this window edits a message of a Drafts folder (opened with
   * /edit): its account and the IMAP UIDs it has had (the clicked message,
   * then the copies /edit and /save create), so a click on it in the list
   * brings this window back instead of opening a second copy.
   */
  sourceMail?: MailComposeSourceMail | null
  /** Signature / encryption asked for this mail (S/MIME or OpenPGP). Only sent, never saved in the draft. */
  crypto?: MailCryptoOptions
  /** True once the user has ticked or unticked "Encrypt": it no longer follows the recipients' keys. */
  cryptoEncryptSetByUser?: boolean
}

export interface MailComposeSourceMail {
  accountId: string
  uids: string[]
}

export interface MailComposeState {
  drafts: Record<string, MailComposeDraft>
  activeDraftId: string | null
  activeDraftUid?: string | null
  openDraftIds: string[]
  isSending: boolean
  sendError: string | null
  pendingInsert: string | null
}

export const MAX_OPEN_DRAFTS = 3

const initialState: MailComposeState = {
  drafts: {},
  activeDraftId: null,
  openDraftIds: [],
  isSending: false,
  sendError: null,
  pendingInsert: null,
}

const mailComposeSlice = createSlice({
  name: 'mailCompose',
  initialState,
  reducers: {
    createDraft: (
      state,
      action: PayloadAction<{
        draftId: string
        inReplyTo?: string
        forwardOf?: string
        /** Content not yet on the server (e.g. restored local mirror). */
        markDirty?: boolean
        initialData?: Partial<
          Omit<
            MailComposeDraft,
            'draftId' | 'createdAt' | 'updatedAt' | 'isDirty'
          >
        >
      }>
    ) => {
      if (state.openDraftIds.length >= MAX_OPEN_DRAFTS) return

      const { draftId, inReplyTo, forwardOf, markDirty, initialData } =
        action.payload
      const now = Date.now()
      state.drafts[draftId] = {
        draftId,
        mailKey: initialData?.mailKey || null,
        to: initialData?.to ?? [],
        cc: initialData?.cc ?? [],
        bcc: initialData?.bcc ?? [],
        subject: initialData?.subject ?? '',
        body: initialData?.body ?? '',
        attachments: initialData?.attachments ?? [],
        inReplyTo,
        forwardOf,
        priority: initialData?.priority ?? MAIL_PRIORITY_NORMAL,
        requestReadReceipt: initialData?.requestReadReceipt ?? false,
        isPlainText: initialData?.isPlainText ?? false,
        isDirty: markDirty ?? false,
        createdAt: now,
        updatedAt: now,
        selectedIdentity: initialData?.selectedIdentity,
        // Explicit key wins (restored drafts / outbox edits). Otherwise the
        // compose header picks the identity's default signature once the
        // user's signature preferences are known.
        selectedSignatureKey: initialData?.selectedSignatureKey ?? null,
        sourceOutboxId: initialData?.sourceOutboxId ?? null,
        sourceMail: initialData?.sourceMail ?? null,
        crypto: initialData?.crypto,
        cryptoEncryptSetByUser: initialData?.cryptoEncryptSetByUser,
      }
      state.openDraftIds.push(draftId)
      state.activeDraftId = draftId
    },

    setActiveDraft: (state, action: PayloadAction<string | null>) => {
      state.activeDraftId = action.payload
    },

    closeDraft: (state, action: PayloadAction<{ draftId: string }>) => {
      state.openDraftIds = state.openDraftIds.filter(
        (draftId) => draftId !== action.payload.draftId
      )
      if (state.activeDraftId === action.payload.draftId) {
        state.activeDraftId =
          state.openDraftIds[state.openDraftIds.length - 1] ?? null
      }
    },

    updateRecipients: (
      state,
      action: PayloadAction<{
        draftId: string
        field: 'to' | 'cc' | 'bcc'
        recipients: MailComposeRecipient[]
      }>
    ) => {
      const { draftId, field, recipients } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft[field] = recipients
        draft.isDirty = true
        draft.updatedAt = Date.now()
      }
    },

    // Keeps recipient names in every open draft in sync with an edited
    // contact.
    renameRecipients: (
      state,
      action: PayloadAction<{ emails: string[]; name?: string }>
    ) => {
      const emails = new Set(
        action.payload.emails.map((email) => email.toLowerCase())
      )
      const name = action.payload.name?.trim() || undefined
      for (const draft of Object.values(state.drafts)) {
        let changed = false
        for (const field of ['to', 'cc', 'bcc'] as const) {
          for (const recipient of draft[field]) {
            if (
              emails.has(recipient.email.toLowerCase()) &&
              recipient.name !== name
            ) {
              if (name) recipient.name = name
              else delete recipient.name
              changed = true
            }
          }
        }
        if (changed) {
          draft.isDirty = true
          draft.updatedAt = Date.now()
        }
      }
    },

    updateMailKey: (
      state,
      action: PayloadAction<{
        draftId: string
        mailKey: string
        /** IMAP UID of the draft after the save that returned this key. */
        mailUid?: string
      }>
    ) => {
      const { draftId, mailKey, mailUid } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.mailKey = mailKey
        if (
          mailUid &&
          draft.sourceMail &&
          !draft.sourceMail.uids.includes(mailUid)
        ) {
          draft.sourceMail.uids.push(mailUid)
        }
      }
    },

    updateSubject: (
      state,
      action: PayloadAction<{ draftId: string; subject: string }>
    ) => {
      const { draftId, subject } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.subject = subject
        draft.isDirty = true
        draft.updatedAt = Date.now()
      }
    },

    updateBody: (
      state,
      action: PayloadAction<{ draftId: string; body: string }>
    ) => {
      const { draftId, body } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.body = body
        draft.isDirty = true
        draft.updatedAt = Date.now()
      }
    },

    addAttachment: (
      state,
      action: PayloadAction<{
        draftId: string
        attachment: MailComposeAttachment
      }>
    ) => {
      const { draftId, attachment } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.attachments.push(attachment)
        draft.isDirty = true
        draft.updatedAt = Date.now()
      }
    },

    updateAttachmentProgress: (
      state,
      action: PayloadAction<{
        draftId: string
        attachmentId: string
        progress: number
        status: MailComposeAttachment['uploadStatus']
        /** Drop the local blob after a successful server upload. */
        dropFile?: boolean
      }>
    ) => {
      const { draftId, attachmentId, progress, status, dropFile } =
        action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        const attachment = draft.attachments.find(
          (a) => a.draftId === attachmentId
        )
        if (attachment) {
          attachment.uploadProgress = progress
          attachment.uploadStatus = status
          if (dropFile) delete attachment.file
        }
      }
    },

    renameAttachment: (
      state,
      action: PayloadAction<{
        draftId: string
        attachmentId: string
        name: string
      }>
    ) => {
      const { draftId, attachmentId, name } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        const attachment = draft.attachments.find(
          (a) => a.draftId === attachmentId
        )
        if (attachment) {
          attachment.name = name
        }
      }
    },

    removeAttachment: (
      state,
      action: PayloadAction<{ draftId: string; attachmentId: string }>
    ) => {
      const { draftId, attachmentId } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.attachments = draft.attachments.filter(
          (a) => a.draftId !== attachmentId
        )
        draft.isDirty = true
        draft.updatedAt = Date.now()
      }
    },

    updatePriority: (
      state,
      action: PayloadAction<{
        draftId: string
        priority: MailComposeDraft['priority']
      }>
    ) => {
      const { draftId, priority } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.priority = priority
        draft.isDirty = true
        draft.updatedAt = Date.now()
      }
    },

    /** Merge a change into the signature / encryption options of a draft. */
    setDraftCrypto: (
      state,
      action: PayloadAction<{
        draftId: string
        crypto: Partial<MailCryptoOptions>
        defaultProtocol?: MailCryptoOptions['protocol']
        /** The user changed "Encrypt" (the automatic choice stops) */
        encryptSetByUser?: boolean
      }>
    ) => {
      const {
        draftId,
        crypto,
        defaultProtocol = 'smime',
        encryptSetByUser,
      } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.crypto = {
          protocol: defaultProtocol,
          sign: false,
          encrypt: false,
          ...draft.crypto,
          ...crypto,
        }
        if (encryptSetByUser) draft.cryptoEncryptSetByUser = true
        draft.updatedAt = Date.now()
      }
    },

    toggleReadReceipt: (state, action: PayloadAction<{ draftId: string }>) => {
      const { draftId } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.requestReadReceipt = !draft.requestReadReceipt
        draft.isDirty = true
        draft.updatedAt = Date.now()
      }
    },

    setPlainTextMode: (
      state,
      action: PayloadAction<{ draftId: string; isPlainText: boolean }>
    ) => {
      const { draftId, isPlainText } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.isPlainText = isPlainText
        draft.updatedAt = Date.now()
      }
    },

    markDraftSaved: (state, action: PayloadAction<{ draftId: string }>) => {
      const { draftId } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.isDirty = false
        draft.lastSaved = Date.now()
      }
    },

    deleteDraft: (state, action: PayloadAction<{ draftId: string }>) => {
      const { draftId } = action.payload
      delete state.drafts[draftId]
      state.openDraftIds = state.openDraftIds.filter(
        (draftId) => draftId !== draftId
      )
      if (state.activeDraftId === draftId) {
        state.activeDraftId =
          state.openDraftIds[state.openDraftIds.length - 1] ?? null
      }
    },

    setSending: (state, action: PayloadAction<boolean>) => {
      state.isSending = action.payload
      if (action.payload) state.sendError = null
    },

    setSendError: (state, action: PayloadAction<string | null>) => {
      state.sendError = action.payload
      state.isSending = false
    },

    clearAllDrafts: (state) => {
      state.drafts = {}
      state.activeDraftId = null
      state.openDraftIds = []
    },

    setPendingInsert: (state, action: PayloadAction<string | null>) => {
      state.pendingInsert = action.payload
    },

    updateIdentity: (
      state,
      action: PayloadAction<{ draftId: string; identity: Identity }>
    ) => {
      const { draftId, identity } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.selectedIdentity = identity
      }
    },

    updateSelectedSignatureKey: (
      state,
      action: PayloadAction<{ draftId: string; key: string | null }>
    ) => {
      const { draftId, key } = action.payload
      const draft = state.drafts[draftId]
      if (draft) {
        draft.selectedSignatureKey = key
      }
    },
  },
})

export const {
  createDraft,
  setActiveDraft,
  closeDraft,
  updateRecipients,
  renameRecipients,
  updateSubject,
  updateBody,
  addAttachment,
  updateAttachmentProgress,
  removeAttachment,
  renameAttachment,
  updatePriority,
  toggleReadReceipt,
  setDraftCrypto,
  setPlainTextMode,
  markDraftSaved,
  deleteDraft,
  setSending,
  setSendError,
  clearAllDrafts,
  setPendingInsert,
  updateIdentity,
  updateSelectedSignatureKey,
  updateMailKey,
} = mailComposeSlice.actions

export default mailComposeSlice.reducer
