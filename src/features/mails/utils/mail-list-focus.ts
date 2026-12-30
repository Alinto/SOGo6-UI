import { createListFocusMemory } from '@/hooks/use-list-focus'

/** Place in the mail list, kept while a mail is open on its own page. */
export const mailListFocus = createListFocusMemory()

/** The mail now open: closing or deleting it brings the focus back to it. */
export function rememberOpenMail(mailId: string) {
  mailListFocus.key = mailId
  mailListFocus.isOpen = true
}
