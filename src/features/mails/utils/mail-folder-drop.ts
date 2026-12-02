import {
  isFolderDragData,
  isMailDragData,
  type MailDragSource,
} from '@/components/dnd/types'
import type { DragEndEvent } from '@dnd-kit/core'
import type { ImapFolderType } from '../mails-types'
import {
  isDraftFolderType,
  isInboxFolderType,
  isJunkFolderType,
  isSentFolderType,
  isTemplateFolderType,
  isTrashFolderType,
  normalizeFolderType,
} from './folder-type-helpers'

export type MailDropTargetState = 'none' | 'allowed' | 'forbidden'

function isReceivedMailSource(sourceType?: ImapFolderType): boolean {
  const source = normalizeFolderType(sourceType)
  if (source == null) return true
  return (
    isInboxFolderType(source) ||
    source === 'NORMAL' ||
    isTrashFolderType(source) ||
    isJunkFolderType(source)
  )
}

/**
 * IMAP special folders are not generic buckets.
 * Inbox holds received mail (including junk restored as ham);
 * Sent / Drafts / Templates only accept their own kind.
 */
export function canDropMailOnFolder({
  sourcePath,
  sourceType,
  destPath,
  destType,
  destSelectable = true,
  sourceCanMoveOut = true,
  destCanInsert = true,
}: {
  sourcePath: string
  sourceType?: ImapFolderType
  destPath: string
  destType?: ImapFolderType
  destSelectable?: boolean
  /** Rights on the source folder allow moving mails out of it. */
  sourceCanMoveOut?: boolean
  /** Rights on the destination folder allow inserting mails into it. */
  destCanInsert?: boolean
}): boolean {
  if (!destPath || destPath === sourcePath) return false
  if (destSelectable === false) return false
  if (!sourceCanMoveOut || !destCanInsert) return false

  const source = normalizeFolderType(sourceType)
  const dest = normalizeFolderType(destType)

  if (isSentFolderType(dest) && !isSentFolderType(source)) return false
  if (isDraftFolderType(dest) && !isDraftFolderType(source)) return false
  if (isTemplateFolderType(dest) && !isTemplateFolderType(source)) return false

  if (isJunkFolderType(dest) || isInboxFolderType(dest)) {
    return isReceivedMailSource(source)
  }

  return true
}

export function getMailDropTargetState(
  source:
    | { folder: string; folderType?: ImapFolderType; canMoveOut?: boolean }
    | null
    | undefined,
  dest: {
    folderPath: string
    folderType?: ImapFolderType
    canInsert?: boolean
  } | null
): MailDropTargetState {
  if (!source || !dest) return 'none'
  return canDropMailOnFolder({
    sourcePath: source.folder,
    sourceType: source.folderType,
    destPath: dest.folderPath,
    destType: dest.folderType,
    sourceCanMoveOut: source.canMoveOut,
    destCanInsert: dest.canInsert,
  })
    ? 'allowed'
    : 'forbidden'
}

export function resolveDraggedMailIds(
  mailId: string,
  selectedIds: string[]
): string[] {
  return selectedIds.includes(mailId) ? selectedIds : [mailId]
}

/** Dropped mail ids grouped by the folder they are moved out of. */
export type MailDropFolders = Record<string, string[]>

export type MailFolderDropAction =
  | { kind: 'noop' }
  | {
      kind: 'spam'
      mailIds: string[]
      accountId: string
      folders: MailDropFolders
    }
  | {
      kind: 'delete'
      mailIds: string[]
      accountId: string
      folders: MailDropFolders
    }
  | {
      kind: 'move'
      mailIds: string[]
      accountId: string
      folders: MailDropFolders
      destination: string
    }

export function resolveMailFolderDrop(
  event: Pick<DragEndEvent, 'active' | 'over'>,
  selectedIds: string[]
): MailFolderDropAction {
  const activeData = event.active.data.current
  const overData = event.over?.data.current
  if (!isMailDragData(activeData) || !isFolderDragData(overData)) {
    return { kind: 'noop' }
  }

  const mailIds = resolveDraggedMailIds(activeData.mailId, selectedIds)
  const grabbedSource: MailDragSource = {
    folder: activeData.folder,
    folderType: activeData.folderType,
    canMoveOut: activeData.canMoveOut,
  }

  // A selection from cross-folder search results mixes folders: group it by
  // the folder each mail really lives in, and require the drop to be allowed
  // from every one of them (like the toolbar actions).
  const sourcesByFolder = new Map<string, MailDragSource>()
  const folders: MailDropFolders = {}
  for (const id of mailIds) {
    const source =
      id === activeData.mailId
        ? grabbedSource
        : (activeData.sources?.[id] ?? grabbedSource)
    // Mails already in the target folder have nowhere to go: leave them
    // out, unless it is the grabbed mail itself (dropping it on its own
    // folder does nothing).
    if (source.folder === overData.folderPath && source !== grabbedSource) {
      continue
    }
    if (!sourcesByFolder.has(source.folder) || source.canMoveOut === false) {
      sourcesByFolder.set(source.folder, source)
    }
    ;(folders[source.folder] ??= []).push(id)
  }

  for (const source of sourcesByFolder.values()) {
    if (
      !canDropMailOnFolder({
        sourcePath: source.folder,
        sourceType: source.folderType,
        destPath: overData.folderPath,
        destType: overData.folderType,
        sourceCanMoveOut: source.canMoveOut,
        destCanInsert: overData.canInsert,
      })
    ) {
      return { kind: 'noop' }
    }
  }

  const base = {
    mailIds: Object.values(folders).flat(),
    accountId: activeData.accountId,
    folders,
  }

  if (isJunkFolderType(overData.folderType)) {
    return { kind: 'spam', ...base }
  }
  if (isTrashFolderType(overData.folderType)) {
    return { kind: 'delete', ...base }
  }
  return {
    kind: 'move',
    ...base,
    destination: overData.folderPath,
  }
}
