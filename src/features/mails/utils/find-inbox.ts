import type { ImapFolder } from '../mails-types'

/** The INBOX of a folder tree (by its special type, else by its path). */
export function findInbox(
  folders: ImapFolder[] | undefined
): ImapFolder | undefined {
  return (
    folders?.find((folder) => folder.type === 'INBOX') ??
    folders?.find((folder) => folder.path === 'INBOX')
  )
}
