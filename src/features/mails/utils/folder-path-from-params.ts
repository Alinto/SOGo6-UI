import { nameSelector, nameSelectorByType } from '../components/utils'
import type { ImapFolder, ImapFolderType } from '../mails-types'
import { getFolderTranslationKey } from './folder-type-helpers'

function decodeFolderSegment(segment: string): string {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

/**
 * Normalizes the `[folder]` route param to an IMAP folder path (e.g. "INBOX/Work").
 */
export function folderPathFromParams(
  folder: string | string[] | undefined
): string {
  if (folder == null) return ''
  const segments = Array.isArray(folder) ? folder : [folder]
  return segments.map(decodeFolderSegment).join('/')
}

export function getFolderDisplayName(
  folderPath: string,
  translateCommons: (key: string) => string,
  folderType?: ImapFolderType
): string {
  const typeKey = nameSelectorByType(folderType)
  if (typeKey) return translateCommons(typeKey)

  const translationKey = nameSelector(folderPath)
  if (translationKey) return translateCommons(translationKey)

  const segments = folderPath.split('/')
  if (segments.length > 1) {
    return segments[segments.length - 1] ?? folderPath
  }

  return folderPath
}

/**
 * Label of a folder from the folder list: the translated name of a special
 * folder (Inbox, Sent, Drafts, Trash, Junk, Templates — by IMAP type), its
 * own name otherwise.
 */
export function getFolderLabel(
  folder: Pick<ImapFolder, 'name' | 'type'>,
  translateCommons: (key: string) => string
): string {
  const translationKey = getFolderTranslationKey(folder.type)
  return translationKey ? translateCommons(translationKey) : folder.name
}
