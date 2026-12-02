import { addNotification } from '@/features/notifications'
import { createApiNotificationHandler } from '@/features/notifications/api-notification-handler'
import { USER_CLASS_ANY, USER_CLASS_USER } from '@/lib/constants/user-class'
import {
  apiSlice,
  FOLDER_MESSAGES_SLICE,
  FOLDER_SHARE_SLICE,
  MAIL_SLICE,
  MAILS_FOLDERS_SLICE,
  SEARCH_MAILS_SLICE,
} from '@/lib/redux/api/api-slice'
import type { RootState } from '@/lib/redux/store'
import { BaseQueryFn, EndpointBuilder } from '@reduxjs/toolkit/query'
import type {
  CreateFolderBody,
  FolderShareData,
  FolderShareUser,
  ImapFolder,
  ImapMessages,
  ImapMessagesBackendResponse,
  MailActionType,
  MailBatchActionFolders,
  MailBatchActionType,
  MailSearchParams,
  UpdateFolderBody,
} from '../mails-types'
import type { MailListFilter } from '../utils/client-mail-list-filter'
import { getFolderPermissions } from '../utils/folder-permissions'
import { getMailActionNotificationKeys } from '../utils/get-mail-action-notification-keys'
import { getMailBatchActionNotificationKeys } from '../utils/get-mail-batch-action-notification-keys'
import {
  toMailBatchActionResult,
  type MailBatchActionResult,
} from '../utils/mail-batch-action-result'
import {
  ANY_AUTHENTICATED_UID,
  buildRightsFromPermissions,
  getActiveAdvancedCodes,
} from '../utils/permission-mapping'
import type { MailboxTag } from '../utils/searchable-mail-tags'
import { sortImapFoldersTree } from '../utils/sort-folders'
import { refreshFolderUnseenCount } from './folder-tree-cache'
import {
  dispatchGetMailSeenPatch,
  dispatchSeenPatchOnAllFolderMessageCaches,
  dispatchSeenPatchOnAllFolderMessageCachesBatch,
  findListItemInFolderCaches,
  folderMessagesCache,
  isFolderRemovingAction,
  isMailActionSeenFlagToggle,
  mailActionInvalidationTags,
  removeMailFromAllFolderCaches,
  removeMailsFromAllFolderCaches,
} from './mails-cache'
import {
  extractBodyFromContents,
  normalizeAttachments,
  normalizeImapFolder,
  normalizeImapFolderTree,
  normalizeMailDetail,
  transformFolderMessagesResponse,
  type BackendResponse,
  type RawImapFolder,
} from './mails-normalizers'

export interface MailListQueryParams {
  page?: number | string
  page_size?: number | string
  sort_by?: 'date' | 'from' | 'cc' | 'size' | 'subject' | 'to'
  sort_order?: 'asc' | 'desc'
  fields?: string
  fields_action?: 'include' | 'exclude'
  filter?: MailListFilter
}

const getFoldersQuery = ({ accountId = '0' }: { accountId?: string } = {}) =>
  `mailboxes/${accountId}/folders`

function appendQueryParams(
  url: string,
  params?: Record<string, string | number | boolean>
): string {
  if (!params || Object.keys(params).length === 0) return url
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    searchParams.append(key, String(value))
  })
  return `${url}?${searchParams.toString()}`
}

const getFolderMessagesQuery = ({
  accountId = '0',
  folder,
  params,
}: {
  accountId?: string
  folder: string
  params?: Record<string, string | number | boolean>
}) =>
  appendQueryParams(
    `mailboxes/${accountId}/folders/${encodeURIComponent(folder)}/mails`,
    params
  )

const getMailQuery = ({
  accountId = '0',
  folder,
  mailId,
}: {
  accountId?: string
  folder: string
  mailId: string
}) =>
  `mailboxes/${accountId}/folders/${encodeURIComponent(folder)}/mails/${encodeURIComponent(mailId)}`

const getEditMailQuery = ({
  accountId = '0',
  folder,
  mailId,
}: {
  accountId?: string
  folder: string
  mailId: string
}) => {
  return getMailQuery({ accountId, folder, mailId }) + '/edit'
}

const getReplyMailQuery = ({
  accountId = '0',
  folder,
  mailId,
}: {
  accountId?: string
  folder: string
  mailId: string
}) => {
  return getMailQuery({ accountId, folder, mailId }) + '/reply'
}

const moveToTrashQuery = ({
  accountId = '0',
  folder,
  mailId,
}: {
  accountId?: string
  folder: string
  mailId: string
}) => ({
  url: `mailboxes/${accountId}/folders/${encodeURIComponent(folder)}/mails/${encodeURIComponent(mailId)}`,
  method: 'DELETE' as const,
})

const mailActionQuery = ({
  accountId = '0',
  folder,
  mailId,
  action,
  data,
}: {
  accountId?: string
  folder: string
  mailId: string
  action: MailActionType
  data?: string | string[] | null
}) => ({
  url: `mailboxes/${accountId}/folders/${encodeURIComponent(folder)}/mails/${encodeURIComponent(mailId)}/action`,
  method: 'POST' as const,
  body: { action, data },
})

const searchMailsQuery = ({
  accountId = '0',
  body,
  params,
}: {
  accountId?: string
  body: MailSearchParams
  params?: Record<string, string | number | boolean>
}) => ({
  url: appendQueryParams(`mailboxes/${accountId}/search`, params),
  method: 'POST' as const,
  body,
})

export function downloadSelectedMailsQuery({
  accountId = '0',
  folders,
}: {
  accountId?: string
  folders: Record<string, number[]>
}) {
  return {
    url: `mailboxes/${accountId}/batch-action`,
    method: 'POST' as const,
    body: { action: 'download' as const, uids: folders },
    responseHandler: async (response: Response) => ({
      blob: await response.blob(),
      contentDisposition: response.headers.get('Content-Disposition'),
    }),
  }
}

const folderUrl = (accountId: string, folderPath: string) =>
  `mailboxes/${accountId}/folders/${encodeURIComponent(folderPath)}`

export const getFolderQuery = ({
  accountId,
  folderPath,
}: {
  accountId: string
  folderPath: string
}) => folderUrl(accountId, folderPath)

export const mailboxTagsQuery = ({ accountId }: { accountId: string }) =>
  `mailboxes/${accountId}/tags`

export const emptyFolderQuery = ({
  accountId,
  folderPath,
}: {
  accountId: string
  folderPath: string
}) => ({
  url: `${folderUrl(accountId, folderPath)}/empty`,
  method: 'POST' as const,
})

/** Flags every mail of the folder as seen, through the folder batch action. */
export const markFolderAsReadQuery = ({
  accountId,
  folderPath,
}: {
  accountId: string
  folderPath: string
}) => ({
  url: `${folderUrl(accountId, folderPath)}/batch-action`,
  method: 'POST' as const,
  body: { action: 'tag' as const, data: ['\\Seen'] },
})

export const purgeMailboxQuery = ({
  accountId,
  date,
  permanentlyDelete,
}: {
  accountId: string
  date?: string
  permanentlyDelete?: boolean
}) => ({
  url: `mailboxes/${accountId}/purge`,
  method: 'POST' as const,
  body: {
    permanently_delete: permanentlyDelete ?? false,
    date: date ?? new Date().toISOString().slice(0, 10),
  },
})

export function folderActionQuery({
  accountId,
  folderPath,
  action,
  data,
}: {
  accountId: string
  folderPath: string
  action: 'rename' | 'type'
  data: string
}) {
  return {
    url: `mailboxes/${accountId}/folders/${encodeURIComponent(folderPath)}/action`,
    method: 'POST' as const,
    body: { action, data },
  }
}

const mailBatchActionQuery = ({
  accountId = '0',
  folders,
  action,
  data,
}: {
  accountId?: string
  folders: MailBatchActionFolders
  action: MailBatchActionType
  data?: string | string[] | null
}) => ({
  url: `mailboxes/${accountId}/batch-action`,
  method: 'POST' as const,
  body: { uids: folders, action, data },
})

interface ShareUserPayload {
  c_email?: string
  uid?: string
  user_class: string
  permissions: string[]
  do_subfolders: boolean
}

function toWireUserClass(userClass: FolderShareUser['userClass']): string {
  if (userClass === 'public-user') return 'public'
  if (userClass === 'any-authenticated-user') return USER_CLASS_ANY
  return USER_CLASS_USER
}

/**
 * The real backend sends the wire shape (`user_class`, `do_subfolders`, no
 * `rights`) documented in the fakeApi mock's WireShareUser; the fakeApi mock
 * itself returns the already-normalized app shape (`userClass`,
 * `applyToSubfolders`, `rights`) since it stores what its own PUT handler
 * built. Accept either.
 */
interface RawFolderShareUser {
  uid: string
  c_email?: string
  userClass?: FolderShareUser['userClass']
  user_class?: string
  rights?: FolderShareUser['rights']
  permissions?: string[]
  applyToSubfolders?: boolean
  do_subfolders?: boolean
}

function fromWireUserClass(userClass?: string): FolderShareUser['userClass'] {
  if (userClass === 'public') return 'public-user'
  if (userClass === USER_CLASS_ANY) return 'any-authenticated-user'
  return 'normal-user'
}

function normalizeFolderShareUser(raw: RawFolderShareUser): FolderShareUser {
  const permissions = raw.permissions ?? []
  const userClass = raw.userClass ?? fromWireUserClass(raw.user_class)
  return {
    // The backend sends uid "anyone" for the "any authenticated user"
    // pseudo-entry; user_class is what actually identifies it, so always key
    // it by the sentinel uid the share dialog looks for (otherwise the dialog
    // adds a second, empty "anyone" row that revokes the access on save).
    uid:
      userClass === 'any-authenticated-user' ? ANY_AUTHENTICATED_UID : raw.uid,
    c_email: raw.c_email,
    userClass,
    rights: raw.rights ?? buildRightsFromPermissions(permissions),
    permissions,
    applyToSubfolders: raw.applyToSubfolders ?? raw.do_subfolders ?? false,
  }
}

// The real backend may return `data` as a bare array of share entries (as
// confirmed for the analogous calendars/address_books endpoints); the
// fakeApi mock returns `data.users` as a Record keyed by uid. Normalize both
// into the Record shape the rest of the app expects.
export function normalizeFolderShareData(data: unknown): FolderShareData {
  if (Array.isArray(data)) {
    const users: FolderShareData['users'] = {}
    for (const u of data as RawFolderShareUser[]) {
      const normalized = normalizeFolderShareUser(u)
      users[normalized.uid] = normalized
    }
    return { users }
  }
  if (data && typeof data === 'object' && 'users' in data) {
    const users: FolderShareData['users'] = {}
    for (const [uid, u] of Object.entries(
      (data as { users: Record<string, RawFolderShareUser> }).users
    )) {
      users[uid] = normalizeFolderShareUser(u)
    }
    return { users }
  }
  return { users: {} }
}

/**
 * The backend applies a PUT's entries in order and maps every `anyone` entry
 * to the same IMAP ACL identifier, so a trailing empty one would revoke the
 * access granted by an earlier one. Keep a single "any authenticated user"
 * entry: the first one carrying rights, else the first one.
 */
function dedupeAnyAuthenticatedUsers(
  users: FolderShareUser[]
): FolderShareUser[] {
  const anyAuthenticated = users.filter(
    (u) => u.userClass === 'any-authenticated-user'
  )
  if (anyAuthenticated.length <= 1) return users
  const kept =
    anyAuthenticated.find((u) => getActiveAdvancedCodes(u.rights).length > 0) ??
    anyAuthenticated[0]
  return users.filter(
    (u) => u.userClass !== 'any-authenticated-user' || u === kept
  )
}

const setFolderShareQuery = ({
  accountId,
  folderPath,
  users,
}: {
  accountId: string
  folderPath: string
  users: FolderShareUser[]
}) => ({
  url: `mailboxes/${accountId}/folders/${encodeURIComponent(folderPath)}/share`,
  method: 'PUT' as const,
  body: dedupeAnyAuthenticatedUsers(users).map((u): ShareUserPayload => {
    const user_class = toWireUserClass(u.userClass)
    return {
      c_email: u.c_email,
      ...(user_class === USER_CLASS_ANY ? {} : { uid: u.uid }),
      user_class,
      permissions: getActiveAdvancedCodes(u.rights),
      do_subfolders: u.applyToSubfolders ?? false,
    }
  }),
})

const injectedEndpoints = apiSlice.injectEndpoints({
  endpoints: (builder: EndpointBuilder<BaseQueryFn, string, 'api'>) => ({
    getFolders: builder.query<ImapFolder[], { accountId?: string }>({
      query: getFoldersQuery,
      transformResponse: (response: BackendResponse<RawImapFolder[]>) => {
        const folders = normalizeImapFolderTree(response.data || [])
        return sortImapFoldersTree(folders)
      },
      providesTags: [MAILS_FOLDERS_SLICE],
    }),

    /** One folder with its counters (no children, no rights). */
    getFolder: builder.query<
      ImapFolder,
      { accountId: string; folderPath: string }
    >({
      query: getFolderQuery,
      transformResponse: (response: BackendResponse<RawImapFolder>) =>
        normalizeImapFolder(response.data),
    }),

    /** Tags (name, color, default flag) used on the mails of a mailbox. */
    getMailboxTags: builder.query<MailboxTag[], { accountId: string }>({
      query: mailboxTagsQuery,
      transformResponse: (response: BackendResponse<MailboxTag[]>) =>
        response.data ?? [],
    }),

    getFolderMessages: builder.query<
      ImapMessagesBackendResponse,
      {
        accountId?: string
        folder: string
        params?: MailListQueryParams & Record<string, string | number | boolean>
      }
    >({
      keepUnusedDataFor: 60,
      query: getFolderMessagesQuery,
      transformResponse: transformFolderMessagesResponse,
      providesTags: (_result, _error, { folder }) => [
        { type: FOLDER_MESSAGES_SLICE, folder },
      ],
    }),

    searchMails: builder.query<
      ImapMessagesBackendResponse,
      {
        accountId?: string
        body: MailSearchParams
        params?: MailListQueryParams & Record<string, string | number | boolean>
      }
    >({
      keepUnusedDataFor: 60,
      query: searchMailsQuery,
      transformResponse: transformFolderMessagesResponse,
      providesTags: (_result, _error, { accountId }) => [
        { type: SEARCH_MAILS_SLICE, id: accountId ?? '0' },
      ],
    }),

    getMail: builder.query<
      ImapMessages,
      {
        accountId?: string
        folder: string
        mailId: string
        /** Prefetch into IndexedDB without marking the message seen. */
        skipMarkRead?: boolean
      }
    >({
      query: getMailQuery,
      transformResponse: (
        response: BackendResponse<ImapMessages> | ImapMessages
      ) => {
        let mail = 'data' in response ? response.data : response

        if (mail.contents && mail.contents.length > 0 && !mail.body) {
          mail = {
            ...mail,
            body: extractBodyFromContents(mail.contents),
          }
        }

        if (mail.attachments) {
          mail = {
            ...mail,
            attachments: normalizeAttachments(mail.attachments),
          }
        }
        return normalizeMailDetail(mail)
      },
      providesTags: (result, error, { mailId }) => [
        { type: MAIL_SLICE, id: mailId },
      ],
      /**
       * Mark-as-read strategy: optimistic patch + IMAP tag dispatched immediately
       * on request, regardless of whether getMail succeeds. This matches Gmail/Outlook
       * behavior — the act of opening a mail marks it read, even if the content fails
       * to load. If the IMAP tag call fails, the optimistic patch is rolled back.
       *
       * Edge case: if the user navigates directly to a mail URL without the folder
       * list being loaded first (findListItemInFolderCaches returns undefined),
       * the mail will NOT be marked as read. This is acceptable and expected.
       */
      async onQueryStarted(arg, { dispatch, getState }) {
        if (arg.skipMarkRead) return
        const accountKey = arg.accountId ?? '0'
        const listItem = findListItemInFolderCaches(
          getState() as RootState,
          accountKey,
          arg.folder,
          arg.mailId
        )
        if (!listItem || listItem.seen) return
        // Opening a mail only marks it read when the user has the `s` right
        // on its folder (e.g. not on a read-only shared folder).
        if (!getFolderPermissions(listItem.rights).canMarkRead) return

        const optimisticPatches = dispatchSeenPatchOnAllFolderMessageCaches(
          dispatch,
          getState() as RootState,
          {
            accountId: arg.accountId,
            folder: arg.folder,
            mailId: arg.mailId,
            seen: true,
          }
        )
        try {
          await dispatch(
            folderMessagesCache.initiateMailAction(
              {
                accountId: arg.accountId,
                folder: arg.folder,
                mailId: arg.mailId,
                action: 'tag',
                data: ['\\Seen'],
              },
              { subscribe: false }
            )
          ).unwrap()
        } catch {
          optimisticPatches.forEach((p) => p.undo())
        }
      },
    }),

    moveToTrash: builder.mutation<
      void,
      {
        accountId?: string
        folder: string
        mailId: string
      }
    >({
      query: moveToTrashQuery,
      async onQueryStarted(arg, { dispatch, getState, queryFulfilled }) {
        const removalPatches = removeMailFromAllFolderCaches(
          dispatch,
          getState() as RootState,
          arg
        )
        try {
          await queryFulfilled
        } catch {
          removalPatches.forEach((p) => p.undo())
        }
        await createApiNotificationHandler(dispatch, {
          successTitle: 'title.success.string',
          successMessage: 'message.success.string',
          errorTitle: 'title.error.string',
          errorMessage: 'message.error.string',
        })(undefined, { queryFulfilled })
      },
      invalidatesTags: (_result, _error, { accountId, folder, mailId }) => [
        { type: FOLDER_MESSAGES_SLICE, folder },
        { type: SEARCH_MAILS_SLICE, id: accountId ?? '0' },
        MAILS_FOLDERS_SLICE,
        { type: MAIL_SLICE, id: mailId },
      ],
    }),

    mailAction: builder.mutation<
      void,
      {
        accountId?: string
        folder: string
        mailId: string
        action: MailActionType
        data?: string | string[] | null
      }
    >({
      query: mailActionQuery,
      async onQueryStarted(arg, { dispatch, getState, queryFulfilled }) {
        const patchResults: Array<{ undo: () => void }> = []
        let getMailPatch: { undo: () => void } | undefined

        if (isMailActionSeenFlagToggle(arg)) {
          const seen = arg.action === 'tag'
          const listItem = findListItemInFolderCaches(
            getState() as RootState,
            arg.accountId ?? '0',
            arg.folder,
            arg.mailId
          )
          const alreadyApplied = listItem != null && listItem.seen === seen

          if (!alreadyApplied) {
            patchResults.push(
              ...dispatchSeenPatchOnAllFolderMessageCaches(
                dispatch,
                getState() as RootState,
                {
                  accountId: arg.accountId,
                  folder: arg.folder,
                  mailId: arg.mailId,
                  seen,
                }
              )
            )
          }

          const mailPatch = dispatchGetMailSeenPatch(dispatch, {
            accountId: arg.accountId,
            folder: arg.folder,
            mailId: arg.mailId,
            seen,
          })
          if (mailPatch) getMailPatch = mailPatch

          try {
            await queryFulfilled
          } catch {
            patchResults.forEach((p) => p.undo())
            getMailPatch?.undo()
          }
          return
        }

        if (isFolderRemovingAction(arg.action)) {
          patchResults.push(
            ...removeMailFromAllFolderCaches(
              dispatch,
              getState() as RootState,
              {
                accountId: arg.accountId,
                folder: arg.folder,
                mailId: arg.mailId,
              }
            )
          )
          try {
            await queryFulfilled
          } catch {
            patchResults.forEach((p) => p.undo())
          }
        }

        const notifKeys = getMailActionNotificationKeys(arg)
        if (notifKeys) {
          await createApiNotificationHandler(dispatch, notifKeys)(undefined, {
            queryFulfilled,
          })
        }
      },
      invalidatesTags: (_result, _error, arg) => [
        ...mailActionInvalidationTags({
          folder: arg.folder,
          action: arg.action,
          data: arg.data,
          mailIds: [arg.mailId],
        }),
        { type: SEARCH_MAILS_SLICE, id: arg.accountId ?? '0' },
      ],
    }),

    mailBatchAction: builder.mutation<
      MailBatchActionResult,
      {
        accountId?: string
        folders: MailBatchActionFolders
        action: MailBatchActionType
        data?: string | string[] | null
      }
    >({
      query: mailBatchActionQuery,
      transformResponse: toMailBatchActionResult,
      async onQueryStarted(arg, { dispatch, getState, queryFulfilled }) {
        // Optimistic patches per folder, so a folder the server rejected can be restored alone.
        const patchesByFolder = new Map<string, Array<{ undo: () => void }>>()
        const folderEntries = Object.entries(arg.folders)
        const seenToggle = isMailActionSeenFlagToggle(arg)

        if (seenToggle) {
          const seen = arg.action === 'tag'
          for (const [folder, mailIds] of folderEntries) {
            patchesByFolder.set(
              folder,
              dispatchSeenPatchOnAllFolderMessageCachesBatch(
                dispatch,
                getState() as RootState,
                {
                  accountId: arg.accountId,
                  folder,
                  mailIds,
                  seen,
                }
              )
            )
          }
        } else if (isFolderRemovingAction(arg.action)) {
          for (const [folder, mailIds] of folderEntries) {
            patchesByFolder.set(
              folder,
              removeMailsFromAllFolderCaches(
                dispatch,
                getState() as RootState,
                {
                  accountId: arg.accountId,
                  folder,
                  mailIds,
                }
              )
            )
          }
        }

        const undoFolders = (folders: Iterable<string>) => {
          for (const folder of folders) {
            patchesByFolder.get(folder)?.forEach((patch) => patch.undo())
          }
        }

        let failedFolders: string[]
        try {
          const { data } = await queryFulfilled
          failedFolders = data.failedFolders
        } catch {
          undoFolders(patchesByFolder.keys())
          const notifKeys = getMailBatchActionNotificationKeys(arg)
          if (notifKeys) {
            await createApiNotificationHandler(dispatch, notifKeys)(undefined, {
              queryFulfilled,
            })
          }
          return
        }

        undoFolders(failedFolders)
        const allFailed =
          failedFolders.length > 0 &&
          failedFolders.length >= folderEntries.length
        const notifKeys = getMailBatchActionNotificationKeys(arg)

        if (allFailed && notifKeys) {
          dispatch(
            addNotification({
              type: 'error',
              title: notifKeys.errorTitle ?? '',
              message: notifKeys.errorMessage ?? '',
              details: failedFolders.join(', '),
              duration: 5000,
            })
          )
          return
        }
        if (failedFolders.length > 0) {
          dispatch(
            addNotification({
              type: 'info',
              title: 'mail_action.bulk_partial.title.string',
              message: 'mail_action.bulk_partial.message.string',
              details: failedFolders.join(', '),
              duration: 8000,
            })
          )
          return
        }
        if (notifKeys) {
          await createApiNotificationHandler(dispatch, notifKeys)(undefined, {
            queryFulfilled,
          })
        }
      },
      invalidatesTags: (_result, _error, arg) =>
        isMailActionSeenFlagToggle(arg)
          ? [
              MAILS_FOLDERS_SLICE,
              { type: SEARCH_MAILS_SLICE, id: arg.accountId ?? '0' },
            ]
          : [
              ...Object.keys(arg.folders).map((folder) => ({
                type: FOLDER_MESSAGES_SLICE,
                folder,
              })),
              { type: SEARCH_MAILS_SLICE, id: arg.accountId ?? '0' },
              MAILS_FOLDERS_SLICE,
              ...Object.values(arg.folders)
                .flat()
                .map((id) => ({ type: MAIL_SLICE, id })),
              ...((arg.action === 'move' || arg.action === 'copy') &&
              typeof arg.data === 'string' &&
              arg.data !== ''
                ? [{ type: FOLDER_MESSAGES_SLICE, folder: arg.data }]
                : []),
            ],
    }),

    downloadMail: builder.mutation<
      Blob,
      {
        accountId?: string
        folder: string
        mailId: string
        format?: 'eml' | 'zip'
      }
    >({
      query: ({ accountId = '0', folder, mailId, format = 'eml' }) => ({
        url: `mailboxes/${accountId}/folders/${encodeURIComponent(folder)}/mails/${encodeURIComponent(mailId)}/download`,
        method: 'POST',
        body: { format },
        responseHandler: (response) => response.blob(),
      }),
    }),

    downloadSelectedMails: builder.mutation<
      { blob: Blob; contentDisposition: string | null },
      { accountId?: string; folders: Record<string, number[]> }
    >({
      query: downloadSelectedMailsQuery,
    }),

    getMailRaw: builder.query<
      string,
      {
        accountId?: string
        folder: string
        mailId: string
      }
    >({
      query: ({ accountId = '0', folder, mailId }) =>
        `mailboxes/${accountId}/folders/${encodeURIComponent(folder)}/mails/${encodeURIComponent(mailId)}/raw`,
      transformResponse: (
        response: BackendResponse<{ raw: string }> | { raw: string }
      ) => ('data' in response ? response.data.raw : response.raw),
    }),

    purgeFolder: builder.mutation<
      { mails_deleted: number },
      {
        accountId: string
        folderPath: string
        date?: string
        applyToSubfolders?: boolean
        permanentlyDelete?: boolean
      }
    >({
      query: ({
        accountId,
        folderPath,
        date,
        applyToSubfolders,
        permanentlyDelete,
      }) => ({
        url: `mailboxes/${accountId}/folders/${encodeURIComponent(folderPath)}/purge`,
        method: 'POST',
        body: {
          do_subfolders: applyToSubfolders ?? true,
          permanently_delete: permanentlyDelete ?? false,
          date: date ?? new Date().toISOString().slice(0, 10),
        },
      }),
      invalidatesTags: (_result, _error, { accountId, folderPath }) => [
        { type: FOLDER_MESSAGES_SLICE, folder: folderPath },
        { type: SEARCH_MAILS_SLICE, id: accountId },
        MAILS_FOLDERS_SLICE,
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'folders_purge.successTitle.string',
          successMessage: 'folders_purge.successMessage.string',
          errorTitle: 'folders_purge.errorTitle.string',
          errorMessage: 'folders_purge.errorMessage.string',
        })(undefined, { queryFulfilled })
      },
    }),

    /** Purges the mails older than `date` in every folder of the mailbox. */
    purgeMailbox: builder.mutation<
      { mails_deleted: number },
      { accountId: string; date?: string; permanentlyDelete?: boolean }
    >({
      query: purgeMailboxQuery,
      transformResponse: (
        response: BackendResponse<{ mails_deleted: number }>
      ) => response.data ?? { mails_deleted: 0 },
      invalidatesTags: (_result, _error, { accountId }) => [
        FOLDER_MESSAGES_SLICE,
        { type: SEARCH_MAILS_SLICE, id: accountId },
        MAILS_FOLDERS_SLICE,
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'mailbox_purge.successTitle.string',
          successMessage: 'mailbox_purge.successMessage.string',
          errorTitle: 'mailbox_purge.errorTitle.string',
          errorMessage: 'mailbox_purge.errorMessage.string',
        })(undefined, { queryFulfilled })
      },
    }),

    /** Flags every mail of a folder as seen, without listing their uids. */
    markFolderAsRead: builder.mutation<
      void,
      { accountId: string; folderPath: string }
    >({
      query: markFolderAsReadQuery,
      transformResponse: () => undefined,
      invalidatesTags: (_result, _error, { accountId, folderPath }) => [
        { type: FOLDER_MESSAGES_SLICE, folder: folderPath },
        { type: SEARCH_MAILS_SLICE, id: accountId },
      ],
      async onQueryStarted(arg, { dispatch, getState, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'folders_mark_as_read.successTitle.string',
          successMessage: 'folders_mark_as_read.successMessage.string',
          errorTitle: 'folders_mark_as_read.errorTitle.string',
          errorMessage: 'folders_mark_as_read.errorMessage.string',
        })(undefined, { queryFulfilled })
        try {
          await queryFulfilled
        } catch {
          return
        }
        await refreshFolderUnseenCount(dispatch, getState, arg)
      },
    }),

    /**
     * Permanently deletes every mail of a Trash or Junk folder. The back also
     * deletes all its subfolders, so the whole folder tree is reloaded.
     */
    emptyFolder: builder.mutation<
      { mails_deleted: number },
      { accountId: string; folderPath: string }
    >({
      query: emptyFolderQuery,
      transformResponse: (
        response: BackendResponse<{ mails_deleted: number }>
      ) => response.data ?? { mails_deleted: 0 },
      invalidatesTags: (_result, _error, { accountId, folderPath }) => [
        { type: FOLDER_MESSAGES_SLICE, folder: folderPath },
        { type: SEARCH_MAILS_SLICE, id: accountId },
        MAILS_FOLDERS_SLICE,
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'folders_empty.successTitle.string',
          successMessage: 'folders_empty.successMessage.string',
          errorTitle: 'folders_empty.errorTitle.string',
          errorMessage: 'folders_empty.errorMessage.string',
        })(undefined, { queryFulfilled })
      },
    }),

    expungeFolder: builder.mutation<
      { mail_deleted: number },
      { accountId: string; folderPath: string }
    >({
      query: ({ accountId, folderPath }) => ({
        url: `mailboxes/${accountId}/folders/${encodeURIComponent(folderPath)}/expunge`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { accountId, folderPath }) => [
        { type: FOLDER_MESSAGES_SLICE, folder: folderPath },
        { type: SEARCH_MAILS_SLICE, id: accountId },
        MAILS_FOLDERS_SLICE,
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'folders_expunge.successTitle.string',
          successMessage: 'folders_expunge.successMessage.string',
          errorTitle: 'folders_expunge.errorTitle.string',
          errorMessage: 'folders_expunge.errorMessage.string',
        })(undefined, { queryFulfilled })
      },
    }),

    getFolderShare: builder.query<
      FolderShareData,
      { accountId: string; folderPath: string }
    >({
      query: ({ accountId, folderPath }) => ({
        url: `mailboxes/${accountId}/folders/${encodeURIComponent(folderPath)}/share`,
        method: 'GET',
      }),
      transformResponse: (response: BackendResponse<unknown>) =>
        normalizeFolderShareData(response.data),
      providesTags: (_result, _error, { folderPath }) => [
        { type: FOLDER_SHARE_SLICE, folder: folderPath },
      ],
    }),

    setFolderShare: builder.mutation<
      FolderShareData,
      {
        accountId: string
        folderPath: string
        users: FolderShareUser[]
      }
    >({
      query: setFolderShareQuery,
      invalidatesTags: (_result, _error, { folderPath }) => [
        'mails/folders',
        { type: FOLDER_SHARE_SLICE, folder: folderPath },
        FOLDER_SHARE_SLICE,
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'folders_share.successTitle.string',
          successMessage: 'folders_share.successMessage.string',
          errorTitle: 'folders_share.errorTitle.string',
          errorMessage: 'folders_share.errorMessage.string',
        })(undefined, { queryFulfilled })
      },
    }),

    createFolder: builder.mutation<
      ImapFolder,
      { accountId: string; body: CreateFolderBody }
    >({
      query: ({ accountId, body }) => ({
        url: `mailboxes/${accountId}/folders`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: BackendResponse<RawImapFolder>) =>
        normalizeImapFolder(response.data),
      invalidatesTags: [MAILS_FOLDERS_SLICE],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'folders_create.success.title.string',
          successMessage: 'folders_create.success.message.string',
          errorTitle: 'folders_create.error.title.string',
          errorMessage: 'folders_create.error.message.string',
        })(undefined, { queryFulfilled })
      },
    }),

    deleteFolder: builder.mutation<
      void,
      { accountId: string; folderPath: string }
    >({
      query: ({ accountId, folderPath }) => ({
        url: `mailboxes/${accountId}/folders/${encodeURIComponent(folderPath)}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { folderPath }) => [
        MAILS_FOLDERS_SLICE,
        { type: FOLDER_MESSAGES_SLICE, folder: folderPath },
        { type: FOLDER_SHARE_SLICE, folder: folderPath },
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'folders_delete.success.title.string',
          successMessage: 'folders_delete.success.message.string',
          errorTitle: 'folders_delete.error.title.string',
          errorMessage: 'folders_delete.error.message.string',
        })(undefined, { queryFulfilled })
      },
    }),

    renameFolder: builder.mutation<
      ImapFolder,
      { accountId: string; folderPath: string; body: UpdateFolderBody }
    >({
      query: ({ accountId, folderPath, body }) =>
        folderActionQuery({
          accountId,
          folderPath,
          action: 'rename',
          data: body.name ?? '',
        }),
      transformResponse: (response: BackendResponse<RawImapFolder>) =>
        normalizeImapFolder(response.data),
      invalidatesTags: (_result, _error, { folderPath }) => [
        MAILS_FOLDERS_SLICE,
        { type: FOLDER_MESSAGES_SLICE, folder: folderPath },
        { type: FOLDER_SHARE_SLICE, folder: folderPath },
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'folders_rename.success.title.string',
          successMessage: 'folders_rename.success.message.string',
          errorTitle: 'folders_rename.error.title.string',
          errorMessage: 'folders_rename.error.message.string',
        })(undefined, { queryFulfilled })
      },
    }),

    setFolderType: builder.mutation<
      ImapFolder,
      { accountId: string; folderPath: string; type: string }
    >({
      query: ({ accountId, folderPath, type }) =>
        folderActionQuery({
          accountId,
          folderPath,
          action: 'type',
          data: type,
        }),
      transformResponse: (response: BackendResponse<RawImapFolder>) =>
        normalizeImapFolder(response.data),
      invalidatesTags: [MAILS_FOLDERS_SLICE],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'folders_set_type.success.title.string',
          successMessage: 'folders_set_type.success.message.string',
          errorTitle: 'folders_set_type.error.title.string',
          errorMessage: 'folders_set_type.error.message.string',
        })(undefined, { queryFulfilled })
      },
    }),

    moveFolder: builder.mutation<
      ImapFolder,
      { accountId: string; folderPath: string; newPath: string }
    >({
      query: ({ accountId, folderPath, newPath }) => ({
        url: `mailboxes/${accountId}/folders/${encodeURIComponent(folderPath)}`,
        method: 'PATCH',
        body: { name: newPath },
      }),
      transformResponse: (response: BackendResponse<RawImapFolder>) =>
        normalizeImapFolder(response.data),
      invalidatesTags: [MAILS_FOLDERS_SLICE],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'folders_move.success.title.string',
          successMessage: 'folders_move.success.message.string',
          errorTitle: 'folders_move.error.title.string',
          errorMessage: 'folders_move.error.message.string',
        })(undefined, { queryFulfilled })
      },
    }),

    exportFolder: builder.mutation<
      { job_id?: string },
      { accountId: string; folderPath: string }
    >({
      query: ({ accountId, folderPath }) => ({
        url: `mailboxes/${accountId}/folders/${encodeURIComponent(folderPath)}/export`,
        method: 'POST',
      }),
      transformResponse: (response: BackendResponse<{ job_id?: string }>) =>
        response.data ?? {},
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await createApiNotificationHandler(dispatch, {
          successTitle: 'folders_export.success.title.string',
          successMessage: 'folders_export.success.message.string',
          errorTitle: 'folders_export.error.title.string',
          errorMessage: 'folders_export.error.message.string',
        })(undefined, { queryFulfilled })
      },
    }),

    getEditMessage: builder.query<
      ImapMessages,
      {
        folder: string
        accountId?: string
        mailId: string
      }
    >({
      query: getEditMailQuery,
      transformResponse: (
        response: BackendResponse<ImapMessages> | ImapMessages
      ) => {
        let mail = 'data' in response ? response.data : response

        if (mail.contents && mail.contents.length > 0 && !mail.body) {
          mail = {
            ...mail,
            body: extractBodyFromContents(mail.contents),
          }
        }

        if (mail.attachments) {
          mail = {
            ...mail,
            attachments: normalizeAttachments(mail.attachments),
          }
        }
        return mail
      },
      providesTags: (result, error, { mailId }) => [
        { type: MAIL_SLICE, id: mailId },
      ],
    }),

    getReplyMessage: builder.query<
      ImapMessages & { key?: string },
      {
        folder: string
        accountId?: string
        mailId: string
      }
    >({
      query: getReplyMailQuery,
      transformResponse: (
        response:
          | (BackendResponse<ImapMessages> & { key?: string })
          | ImapMessages
      ) => {
        let mail: ImapMessages & { key?: string } =
          'data' in response ? { ...response.data } : response

        if (mail.contents && mail.contents.length > 0 && !mail.body) {
          mail = {
            ...mail,
            body: extractBodyFromContents(mail.contents),
          }
        }

        if (mail.attachments) {
          mail = {
            ...mail,
            attachments: normalizeAttachments(mail.attachments),
          }
        }
        return mail
      },
      providesTags: (result, error, { mailId }) => [
        { type: MAIL_SLICE, id: mailId },
      ],
    }),
  }),
  overrideExisting: true,
})

export const {
  useGetFoldersQuery,
  useLazyGetFoldersQuery,
  useGetFolderMessagesQuery,
  useSearchMailsQuery,
  useGetMailQuery,
  useLazyGetMailQuery,
  useLazyGetEditMessageQuery,
  useLazyGetReplyMessageQuery,
  useMoveToTrashMutation,
  useMailActionMutation,
  useMailBatchActionMutation,
  useDownloadMailMutation,
  useDownloadSelectedMailsMutation,
  useLazyGetMailRawQuery,
  useGetFolderQuery,
  useGetMailboxTagsQuery,
  usePurgeFolderMutation,
  usePurgeMailboxMutation,
  useMarkFolderAsReadMutation,
  useEmptyFolderMutation,
  useExpungeFolderMutation,
  useGetFolderShareQuery,
  useLazyGetFolderShareQuery,
  useSetFolderShareMutation,
  useCreateFolderMutation,
  useDeleteFolderMutation,
  useRenameFolderMutation,
  useSetFolderTypeMutation,
  useMoveFolderMutation,
  useExportFolderMutation,
} = injectedEndpoints

export const mailsApiEndpoints = injectedEndpoints

export {
  getFolderMessagesQuery,
  getFoldersQuery,
  getMailQuery,
  mailActionQuery,
  mailBatchActionQuery,
  moveToTrashQuery,
  setFolderShareQuery,
}
