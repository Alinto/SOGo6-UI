import type { MailCryptoInfo } from './crypto/crypto-types'
export type ImapFolderType =
  | 'INBOX'
  | 'SENT'
  | 'DRAFT'
  | 'DRAFTS'
  | 'TRASH'
  | 'JUNK'
  | 'TEMPLATE'
  | 'NORMAL'

export type MailActionType =
  | 'tag'
  | 'untag'
  | 'move'
  | 'spam'
  | 'ham'
  | 'copy'
  | 'phishing'
  | 'illegal'

export type MailBatchActionType = MailActionType | 'delete'

/**
 * Uids to act on, grouped by source folder. Lets a single batch-action
 * request span several folders at once (e.g. a selection made from
 * cross-folder search results).
 */
export type MailBatchActionFolders = Record<string, string[]>

export interface ImapFolder {
  name: string
  path: string
  unseen_count: number
  messages: number
  flags: string[]
  delimiter: string
  readOnly: boolean
  selectable: boolean
  default?: boolean
  type?: ImapFolderType
  /**
   * Rights of the connected user on this folder (IMAP ACL). `undefined` means
   * the backend did not send any (legacy/fake API): treated as full rights.
   * An empty object means no right at all.
   */
  rights?: FolderShareRights
  subfolders?: ImapFolder[]
  children?: ImapFolder[]
}

export interface ImapMessagesList {
  id: string
  subject: string
  from: { name: string; email: string }
  to: { name: string; email: string }[]
  date: string
  seen: boolean
  flagged: boolean
  hasAttachment: boolean
  /** S/MIME or OpenPGP signature (API: `is_signed`); its parts are not counted in `hasAttachment`. */
  isSigned?: boolean
  /** S/MIME or OpenPGP encryption (API: `is_encrypted`). */
  isEncrypted?: boolean
  snippet: string
  size?: number
  answered: boolean
  forwarded: boolean
  deleted: boolean
  /** 1–5, 3 = normal ; 1–2 = haute priorité */
  priority: number
  /** Ex. `"event"`, `"contact"` (API : `mail_type`) */
  mailType: string[]
  /** IMAP keywords/flags, incl. custom mail category names (e.g. "Work"). */
  flags?: string[]
  /** Folder the message actually lives in. Only set on search results, which can span multiple folders. */
  folder?: string
  /** Rights of the connected user on the message's folder, when sent by the backend. */
  rights?: FolderShareRights
}

export interface ImapAttachmentPart {
  partId: string
  name: string
  contentType: string
  size: number
  /** Content-ID of an inline image, without the cid: prefix or angle brackets. */
  contentId?: string
}

export interface ImapAttachments {
  parts?: ImapAttachmentPart[]
  zipUri?: string
  count: number
}

/** Calendar / contact metadata attached to a mail (API: `mail_type_data`). */
export interface MailTypeDataItem {
  ics_content?: string
  vcard_content?: string
  /** Set by backend after inbound iMIP processing (phase 2). */
  event_key?: string
  method?: string
}

export interface ImapMessages {
  id?: string
  uid?: string
  attachments:
    | ImapAttachments
    | Array<{
        contentType: string
        extension: string
        filename: string
        size: number
        contentId?: string
      }>
  contentUri?: string
  seen: boolean
  answered: boolean
  recent?: boolean
  deleted: boolean
  hasAttachment?: boolean
  has_attachment?: boolean
  important?: boolean
  date: number | string
  subject: string
  isMailingList?: boolean
  from: { name: string; email: string }
  to: Array<{ name: string; email: string }>
  cc: Array<{ name: string; email: string }>
  bcc?: Array<{ name: string; email: string }>
  reply_to?: Array<{ name: string; email: string }>
  size: number
  imageBlocked?: boolean
  body?: string
  contents?: Array<{
    content: string
    contentType: string
    shouldDisplayAttachment: boolean
  }>
  flags?: string[]
  flagged?: boolean
  return_path?: string
  priority?: number
  should_ask_receipt?: boolean
  is_signed?: boolean
  is_encrypted?: boolean
  /** Signature / encryption state (S/MIME, OpenPGP), null for a plain mail */
  crypto?: MailCryptoInfo | null
  valid?: boolean | null
  certificates?: unknown[]
  /** Ex. `"event"`, `"contact"` (API snake_case). */
  mail_type?: string[]
  mailType?: string[]
  mail_type_data?: MailTypeDataItem[]
  mailTypeData?: MailTypeDataItem[]
  /** Rights of the connected user on the message's folder, when sent by the backend. */
  rights?: FolderShareRights
}

export interface ImapMessagesAPIResponse {
  /** Éléments bruts avant `mapMailToListItem` (API / fakeApi). */
  messages: unknown[]
  total: number
  pageSize: number
  page: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface ImapMessagesBackendResponse {
  mails: ImapMessagesList[]
  total: number
  page: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface FolderShareRights {
  userCanViewFolder?: 0 | 1
  userCanReadMails?: 0 | 1
  userCanMarkMailsRead?: 0 | 1
  userCanWriteMails?: 0 | 1
  userCanInsertMails?: 0 | 1
  userCanPostMails?: 0 | 1
  userCanCreateSubfolders?: 0 | 1
  userCanRemoveFolder?: 0 | 1
  userCanEraseMails?: 0 | 1
  userCanExpungeFolder?: 0 | 1
  userIsAdministrator?: 0 | 1
}

/**
 * 'any-authenticated-user' is the pseudo-entry granting access to anyone
 * logged in (gated by the SOGO_D_FOLDER_DISABLE_SHARING_ANY_AUTH admin
 * setting), distinct from 'public-user' (anonymous/public access).
 */
export type FolderShareUserClass =
  | 'normal-user'
  | 'public-user'
  | 'any-authenticated-user'

export interface FolderShareUser {
  uid: string
  c_email?: string
  userClass: FolderShareUserClass
  isGroup?: number
  rights: FolderShareRights
  /** Active advanced permission codes for this user (e.g. ['l','r','s']). */
  permissions?: string[]
  /** Whether this user's permissions should also be applied to subfolders. */
  applyToSubfolders?: boolean
}

export interface FolderShareData {
  users: Record<
    string,
    {
      uid: string
      c_email?: string
      userClass: FolderShareUserClass
      rights: FolderShareRights
      permissions?: string[]
      applyToSubfolders?: boolean
    }
  >
}

export type SimplifiedPermissionKey =
  | 'read'
  | 'modify'
  | 'delete'
  | 'move'
  | 'administerRights'
  | 'administerSubfolders'

export interface CreateFolderBody {
  name: string
  parent: string // empty string "" for root-level folder
}

export interface UpdateFolderBody {
  name?: string
  subscribed?: number
  type?: string
}

/**
 * Simple-search field scope(s): which underlying param(s) the query text is
 * written to. Several scopes can be active at once (e.g. "subject" and
 * "sender" together).
 */
export type MailSearchFieldScope =
  | 'subject'
  | 'sender'
  | 'to'
  | 'entire_message'

export interface MailSearchDateRange {
  start?: string
  end?: string
}

/** Filter by mail size, using the native IMAP LARGER/SMALLER search keys. */
export interface MailSearchSize {
  value: number
  operator: '>' | '<'
  unit: 'kb' | 'mb' | 'gb'
}

/** Body accepted by `POST mailboxes/{accountId}/search`. */
export interface MailSearchParams {
  text?: string
  from?: string[]
  to?: string[]
  bcc?: string[]
  subject?: string
  has_attachment?: boolean
  attachment_type?: string[]
  date_range?: MailSearchDateRange
  size?: MailSearchSize
  is_read?: boolean
  is_flagged?: boolean
  folders?: string[]
  labels?: string[]
  /**
   * How the labels combine with each other: every label (AND) or any of them
   * (OR). They then form one criterion, combined with the others by
   * `operator`. Absent: the labels follow `operator`.
   */
  labels_operator?: 'AND' | 'OR'
  operator?: 'AND' | 'OR'
  include_subfolders?: boolean
}
