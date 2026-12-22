'use client'

import React, { useCallback, useState } from 'react'

import ThemeMenuItems from '@/components/theme-menu-items'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { useLogoutMutation } from '@/features/auth/components/store/auth.api'
import { logout } from '@/features/auth/components/store/auth.slice'
import { getAuthUserId } from '@/features/offline/auth/get-auth-token'
import { waitForLogoutWipe } from '@/features/offline/auth/logout-wipe'
import { redirectAfterLogout } from '@/features/offline/auth/redirect-after-logout'
import { countPendingOutbox } from '@/features/offline/db/outbox-store'
import { isPwaOutboxEnabled } from '@/features/offline/flags'
import { useOutboxList } from '@/features/offline/hooks/use-outbox'
import { useOfflineNav } from '@/features/offline/offline-nav-context'
import { ProfileAvatar } from '@/features/user-profile/components/profile-avatar'
import { useProfile } from '@/features/user-profile/hooks/use-profile'
import {
  SETTINGS_GROUPS,
  settingsSectionHref,
} from '@/features/user-settings/settings-groups'
import { PP_DEFAULT } from '@/features/user-settings/store/user-preferences-api-types'
import { useIsMobile } from '@/hooks/use-mobile'
import { useRouter } from '@/lib/i18n/navigation'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import {
  CircleUserRound,
  LogOut,
  PersonStanding,
  Settings,
  ShieldCheck,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'

const HeaderDropdown: React.FC = () => {
  const t = useTranslations('HEADER')
  const tPwa = useTranslations('PWA')
  const isMobile = useIsMobile()
  const { theme, setTheme } = useTheme()
  const dispatch = useAppDispatch()
  const { push } = useRouter()
  const { navigateApp } = useOfflineNav()
  const { user, isLoading, isError, preferences } = useProfile()
  const { pendingCount } = useOutboxList()
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false)
  const [revokeSession] = useLogoutMutation()

  // Fallback to auth.user if profile API failed
  const authUser = useAppSelector((state) => state.auth.user)
  const displayUser = isError ? authUser : user

  const userName = displayUser?.cn || t('account.defaultUser.string')
  const userEmail = displayUser?.email || ''

  // Get profile picture source from user preferences (defaults to PP_DEFAULT)
  const profilePictureSource =
    preferences?.USER_GENERAL?.SOGO_U_PROFILE_PICTURE || PP_DEFAULT

  const performLogout = useCallback(() => {
    const finishLocalLogout = () => {
      // The logout listener wipes the offline data; leave once it is done.
      dispatch(logout())
      void waitForLogoutWipe().finally(() => redirectAfterLogout(push))
    }

    const online =
      typeof navigator === 'undefined' || navigator.onLine !== false
    if (!online) {
      finishLocalLogout()
      return
    }

    void revokeSession()
      .unwrap()
      .catch(() => undefined)
      .finally(finishLocalLogout)
  }, [dispatch, push, revokeSession])

  const handleLogoutClick = async () => {
    let count = pendingCount
    const userId = authUser?.uid ?? getAuthUserId()
    if (userId && isPwaOutboxEnabled()) {
      try {
        count = await countPendingOutbox(userId)
      } catch {
        count = pendingCount
      }
    }
    if (count > 0) {
      window.setTimeout(() => setConfirmLogoutOpen(true), 0)
      return
    }
    performLogout()
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-4">
        <Skeleton className="h-10 w-10 rounded-full" />
        {!isMobile && (
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-32" />
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="hover:cursor-pointer" asChild>
          <button
            type="button"
            data-testid="header-dropdown-trigger"
            title={userEmail}
            aria-label={t('account.menu.string', { name: userName })}
            className="focus-visible:ring-ring flex items-center gap-2 rounded-full py-0.5 pr-3 pl-0.5 outline-none focus-visible:ring-2"
          >
            <ProfileAvatar
              pictureSource={profilePictureSource}
              email={userEmail}
              fallbackUsername={displayUser?.cn}
              useInitialsFallback={true}
              colorFallback
              size="sm"
              className="size-8"
            />
            {!isMobile && (
              <span className="text-header-foreground hidden max-w-40 truncate text-sm font-medium lg:inline">
                {userName}
              </span>
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64">
          <DropdownMenuLabel className="flex items-center gap-3 font-normal">
            <ProfileAvatar
              pictureSource={profilePictureSource}
              email={userEmail}
              fallbackUsername={displayUser?.cn}
              useInitialsFallback={true}
              colorFallback
              size="sm"
              className="size-9 shrink-0"
            />
            <span className="flex min-w-0 flex-col">
              <span className="text-foreground truncate font-medium">
                {userName}
              </span>
              <span className="text-muted-foreground truncate text-xs">
                {userEmail}
              </span>
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <div className="flex items-center justify-between gap-2 px-2 py-1">
            <span className="text-muted-foreground text-sm">
              {t('theme.title.string')}
            </span>
            <ThemeMenuItems />
          </div>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <PersonStanding className="text-muted-foreground" />
              {t('theme.accessibility.string')}
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup
                  value={theme}
                  onValueChange={(value) => setTheme(value)}
                >
                  <DropdownMenuRadioItem value="dyslexia">
                    {t('theme.dyslexia.string')}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="tritanopia">
                    {t('theme.tritanopia.string')}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="deuteranopia">
                    {t('theme.deuteranopia.string')}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="protanopia">
                    {t('theme.protanopia.string')}
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() =>
              navigateApp(settingsSectionHref('account', 'profile'))
            }
          >
            <CircleUserRound className="text-muted-foreground size-4" />
            {t('account.profile.string')}
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() =>
              navigateApp(settingsSectionHref('account', 'security'))
            }
          >
            <ShieldCheck className="text-muted-foreground size-4" />
            {t('account.security.string')}
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => navigateApp(SETTINGS_GROUPS.account)}
          >
            <Settings className="text-muted-foreground size-4" />
            {t('settings.title.string')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer"
            onSelect={(event) => {
              event.preventDefault()
              void handleLogoutClick()
            }}
          >
            <LogOut className="text-muted-foreground size-4" />
            {t('logout.string')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirmLogoutOpen} onOpenChange={setConfirmLogoutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {tPwa('logout_outbox_confirm_title.string')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {tPwa('logout_outbox_confirm_body.string')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmLogoutOpen(false)}>
              {tPwa('outbox_cancel.string')}
            </AlertDialogCancel>
            <AlertDialogAction onClick={performLogout}>
              {tPwa('logout_outbox_confirm_action.string')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default HeaderDropdown
