import type { AppIconName } from '@/components/ui/app-icon'
import type { ImapFolderType } from '../mails-types'
import {
  getFolderIcon,
  getFolderTranslationKey,
} from '../utils/folder-type-helpers'
import { FOLDERS_NAME } from './constants'

const iconSelectorByType = (
  type?: ImapFolderType,
  defaultIcon?: AppIconName
): AppIconName => getFolderIcon(type, defaultIcon)

/** @deprecated Prefer getFolderTranslationKey(folder.type) for system folders */
const nameSelector = (name: string): string | undefined => {
  if (name.toLocaleLowerCase() === FOLDERS_NAME.INBOX.toLocaleLowerCase())
    return 'folders.inbox.string'
  if (name.toLocaleLowerCase() === FOLDERS_NAME.SENT.toLocaleLowerCase())
    return 'folders.sent.string'
  if (name.toLocaleLowerCase() === FOLDERS_NAME.DRAFT.toLocaleLowerCase())
    return 'folders.drafts.string'
  if (name.toLocaleLowerCase() === FOLDERS_NAME.TRASH.toLocaleLowerCase())
    return 'folders.trash.string'
  if (name.toLocaleLowerCase() === FOLDERS_NAME.JUNK.toLocaleLowerCase())
    return 'folders.junk.string'
  return undefined
}

const nameSelectorByType = (type?: ImapFolderType): string | undefined =>
  getFolderTranslationKey(type)

export { iconSelectorByType, nameSelector, nameSelectorByType }
