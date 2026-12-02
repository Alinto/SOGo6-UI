/** Where a user lands after login when no default view applies. */
export const DEFAULT_POST_LOGIN_PATH = '/u/0/INBOX'

/**
 * Route of the default view chosen in the settings (`SOGO_U_FIRST_MODULE`:
 * 'mail' | 'calendar' | 'contact' | 'last'). The last visited module is not
 * remembered yet, so 'last' (like a missing or unknown value) opens the inbox.
 */
export function getFirstModulePath(firstModule?: string | null): string {
  switch (firstModule) {
    case 'calendar':
      return '/calendars'
    case 'contact':
      return '/address_books'
    default:
      return DEFAULT_POST_LOGIN_PATH
  }
}
