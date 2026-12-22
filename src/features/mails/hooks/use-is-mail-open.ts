import { usePathname } from 'next/navigation'

const MAIL_PATH = /\/u\/[^/]+\/[^/]+\/[^/]+\/?$/

/**
 * A mail is open: `/u/[account]/[folder]/[mail_id]`. Read from the address:
 * back in the folder, `useParams()` still has the `mail_id` of the
 * `@visualization` slot, which Next.js keeps.
 */
export function useIsMailOpen(): boolean {
  return MAIL_PATH.test(usePathname() ?? '')
}
