import { shouldSkipDocumentNav } from '@/features/offline/network/skip-document-nav'
import { useNetworkStatus } from '@/features/offline/network/use-network-status'
import { useOfflineNav } from '@/features/offline/offline-nav-context'
import { usePathname, useRouter } from '@/lib/i18n/navigation'
import { useCallback } from 'react'

export type AppModule = 'mail' | 'address_books' | 'calendars' | 'tasks'

export const APP_MODULES: readonly AppModule[] = [
  'mail',
  'address_books',
  'calendars',
  'tasks',
]

const MODULE_HREF: Record<Exclude<AppModule, 'mail'>, string> = {
  address_books: '/address_books',
  calendars: '/calendars',
  tasks: '/tasks',
}

const MAIL_HOME = '/u/0/INBOX'

function moduleFromPath(pathname: string): AppModule | null {
  const firstPathPart = pathname.split('/')[1] || ''
  if (firstPathPart === 'u') return 'mail'
  if (
    firstPathPart === 'address_books' ||
    firstPathPart === 'calendars' ||
    firstPathPart === 'tasks'
  ) {
    return firstPathPart
  }
  return null
}

export function isAppModule(value: string): value is AppModule {
  return (APP_MODULES as readonly string[]).includes(value)
}

/**
 * The module (mail, contacts, calendar, tasks) the user is in, and how to go
 * to another one. Shared by the module tabs (mobile drawer) and the module
 * rail (desktop). Offline, a module that is not available is shown in an
 * overlay over the mail pages: that module counts as the active one.
 */
export function useActiveModule(): {
  activeModule: AppModule | null
  selectModule: (module: AppModule) => void
} {
  const pathname = usePathname()
  const { push } = useRouter()
  const { view, navigateApp, closeOverlay } = useOfflineNav()
  const { isOnline, isProbing } = useNetworkStatus()
  const skipNav = shouldSkipDocumentNav(isOnline, isProbing)

  let activeModule = moduleFromPath(pathname)
  if (view.kind === 'unavailable') {
    if (view.target === 'contacts') activeModule = 'address_books'
    else if (view.target === 'calendar') activeModule = 'calendars'
    else if (view.target === 'tasks') activeModule = 'tasks'
  }

  const selectModule = useCallback(
    (module: AppModule) => {
      if (module === 'mail') {
        if (skipNav) {
          closeOverlay()
          return
        }
        push(MAIL_HOME)
        return
      }
      navigateApp(MODULE_HREF[module])
    },
    [skipNav, closeOverlay, push, navigateApp]
  )

  return { activeModule, selectModule }
}
