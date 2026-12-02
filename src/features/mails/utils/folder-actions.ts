import type { ImapFolder, ImapFolderType } from '../mails-types'
import {
  isJunkFolderType,
  isNormalFolderType,
  isTrashFolderType,
  isVirtualFolder,
} from './folder-type-helpers'

import type { SogoModule } from '@/features/user-profile/profile-types'
import { canRenameFolder } from './can-rename-folder'
import {
  getPermissionsForFolder,
  type FolderPermissions,
} from './folder-permissions'

export type FolderActionId =
  | 'rename'
  | 'mark_as_read'
  | 'new_subfolder'
  | 'sharing'
  | 'export'
  | 'purge'
  | 'expunge'
  | 'empty_folder'
  | 'move_to'
  | 'set_as'
  | 'delete'

export interface FolderActionDefinition {
  id: FolderActionId
  translationKey: string
  disabled?: boolean
  disabledReasonKey?: string
  destructive?: boolean
  separatorBefore?: boolean
}

export interface GetFolderActionsOptions {
  mailPurgeAllow?: boolean
  folderExportDisabled?: boolean
  folderSharingDisabled?: SogoModule[]
}

const ACTION_UNAVAILABLE_KEY = 'folders.actions.action_unavailable.string'
const PERMISSION_DENIED_KEY = 'folders.actions.permission_denied.string'

/** Folder export and move stay unimplemented on the backend. */
const BACKEND_BLOCKED_ACTIONS = new Set<FolderActionId>(['export', 'move_to'])

/** Whether the user's rights on the folder allow the given action. */
function isActionPermitted(
  id: FolderActionId,
  permissions: FolderPermissions
): boolean {
  switch (id) {
    case 'mark_as_read':
      return permissions.canMarkRead
    case 'new_subfolder':
      return permissions.canCreateSubfolder
    case 'sharing':
      return permissions.canAdmin
    case 'export':
      return permissions.canRead
    case 'purge':
      // Purging flags mails \Deleted (`t`), then expunges them (`e`).
      return permissions.canDelete
    case 'expunge':
      return permissions.canExpunge
    case 'empty_folder':
      return permissions.canEmpty
    case 'rename':
    case 'move_to':
      return permissions.canRename
    case 'delete':
      return permissions.canRemoveFolder
    case 'set_as':
      return true
  }
}

function isNormalOnlyAction(id: FolderActionId): boolean {
  return (
    id === 'rename' || id === 'move_to' || id === 'delete' || id === 'set_as'
  )
}

function buildAction(
  id: FolderActionId,
  translationKey: string,
  options?: Partial<FolderActionDefinition> & {
    permissions?: FolderPermissions
  }
): FolderActionDefinition {
  const backendBlocked = BACKEND_BLOCKED_ACTIONS.has(id)
  const permissionDenied =
    !backendBlocked &&
    options?.permissions != null &&
    !isActionPermitted(id, options.permissions)
  return {
    id,
    translationKey,
    disabled: backendBlocked || permissionDenied || options?.disabled,
    disabledReasonKey: backendBlocked
      ? ACTION_UNAVAILABLE_KEY
      : permissionDenied
        ? PERMISSION_DENIED_KEY
        : options?.disabledReasonKey,
    destructive: options?.destructive,
    separatorBefore: options?.separatorBefore,
  }
}

type FolderNode = Pick<ImapFolder, 'selectable' | 'rights'> &
  Partial<Pick<ImapFolder, 'subfolders' | 'children'>>

/**
 * Whether every real (selectable) folder below `folder` may be removed (`x`).
 * Deleting a virtual node moves each of its subfolders to the trash one by
 * one, so a single forbidden subfolder (e.g. under another user's shared
 * root) would leave a partial deletion behind.
 */
function canRemoveAllSubfolders(folder: FolderNode): boolean {
  const children = folder.subfolders ?? folder.children ?? []
  return children.every(
    (child) =>
      (isVirtualFolder(child) ||
        getPermissionsForFolder(child).canRemoveFolder) &&
      canRemoveAllSubfolders(child)
  )
}

export function getFolderActions(
  folder: Pick<ImapFolder, 'type' | 'default'> & FolderNode,
  options: GetFolderActionsOptions = {}
): FolderActionDefinition[] {
  const {
    mailPurgeAllow = false,
    folderSharingDisabled = [],
    folderExportDisabled,
  } = options
  const isSharingDisabled = folderSharingDisabled.includes('mail')
  const permissions = getPermissionsForFolder(folder)

  if (isVirtualFolder(folder)) {
    // A virtual node has no rights of its own: judge it on its subfolders.
    const permitted = canRemoveAllSubfolders(folder)
    return [
      buildAction('delete', 'folders.actions.delete.string', {
        destructive: true,
        disabled: !permitted,
        disabledReasonKey: permitted ? undefined : PERMISSION_DENIED_KEY,
      }),
    ]
  }

  const folderType = folder.type
  const isNormal = isNormalFolderType(folderType)
  const isTrashOrJunk =
    isTrashFolderType(folderType) || isJunkFolderType(folderType)

  const build = (
    id: FolderActionId,
    translationKey: string,
    actionOptions?: Partial<FolderActionDefinition>
  ) => buildAction(id, translationKey, { ...actionOptions, permissions })

  const actions: FolderActionDefinition[] = [
    build('mark_as_read', 'folders.actions.mark_as_read.string'),
    build('new_subfolder', 'folders.actions.new_subfolder.string'),
  ]

  if (!isSharingDisabled) {
    actions.push(
      build('sharing', 'folders.actions.sharing.string', {
        separatorBefore: true,
      })
    )
  }

  if (!folderExportDisabled) {
    actions.push(
      build('export', 'folders.actions.export.string', {
        separatorBefore: !isSharingDisabled,
      })
    )
  }

  if (mailPurgeAllow) {
    actions.push(
      build('purge', 'folders.actions.purge.string', {
        separatorBefore: true,
      })
    )
  }

  actions.push(
    build('expunge', 'folders.actions.expunge.string', {
      separatorBefore: !mailPurgeAllow,
    })
  )

  if (isTrashOrJunk) {
    actions.push(
      build('empty_folder', 'folders.actions.empty_folder.string', {
        separatorBefore: true,
      })
    )
  }

  if (isNormal) {
    const renameAllowed = canRenameFolder(folder)
    if (renameAllowed) {
      actions.push(
        build('rename', 'folders.actions.rename.string', {
          separatorBefore: true,
        })
      )
    }
    actions.push(
      build('move_to', 'folders.actions.move_to.string'),
      build('set_as', 'folders.actions.set_as.string'),
      build('delete', 'folders.actions.delete.string', {
        destructive: true,
        separatorBefore: true,
      })
    )
  }

  return actions.filter((action) => {
    if (isNormalOnlyAction(action.id)) {
      return isNormal
    }
    return true
  })
}

export const SET_AS_FOLDER_TYPES: ImapFolderType[] = [
  'DRAFT',
  'SENT',
  'TRASH',
  'JUNK',
  'TEMPLATE',
]
