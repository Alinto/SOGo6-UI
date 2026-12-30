'use client'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonList from '@/components/ui/skeletons/skeleton-list'
import Spinner from '@/components/ui/spinner'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import ShareUserPicker, {
  type SharePickedUser,
} from '@/features/address_books/components/share-user-picker'
import { useProfile } from '@/features/user-profile'
import { useAnnounceRemoved } from '@/hooks/use-announce-removed'
import { useListFocus } from '@/hooks/use-list-focus'
import { ChevronDown, Mail, Trash2, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import React from 'react'
import type { FolderShareUser } from '../../mails-types'
import {
  useGetFolderShareQuery,
  useSetFolderShareMutation,
} from '../../store/mails-api'
import { ANY_AUTHENTICATED_UID } from '../../utils/permission-mapping'
import type { UserPermissionsChange } from './user-permissions-editor'
import { UserPermissionsEditor } from './user-permissions-editor'

interface ShareFolderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  accountId: string
  folderPath: string
  folderName: string
  /** Hides the "add user" input/button — used when only editing/removing existing grants is allowed. */
  allowAddUsers?: boolean
}

function getInitials(email?: string): string {
  if (email) {
    return email.slice(0, 2).toUpperCase()
  }
  return '?'
}

export function ShareFolderDialog({
  open,
  onOpenChange,
  accountId,
  folderPath,
  folderName,
  allowAddUsers = true,
}: ShareFolderDialogProps) {
  const t = useTranslations('MAILS_COMMONS')
  const { mainAccount, folderSharingDisabledAnyAuth } = useProfile()
  const anyAuthenticatedSharingDisabled =
    folderSharingDisabledAnyAuth.includes('mail')

  const [localUsers, setLocalUsers] = React.useState<FolderShareUser[]>([])
  const [expandedUid, setExpandedUid] = React.useState<string | null>(null)

  const { data, isLoading } = useGetFolderShareQuery(
    { accountId, folderPath },
    { skip: !open }
  )

  const [setFolderShare, { isLoading: isSaving }] = useSetFolderShareMutation()

  React.useEffect(() => {
    if (data?.users) {
      const users: FolderShareUser[] = Object.values(data.users).map((u) => ({
        uid: u.uid,
        c_email: u.c_email,
        userClass: u.userClass,
        rights: u.rights,
        permissions: u.permissions,
        applyToSubfolders: u.applyToSubfolders ?? false,
      }))

      const hasAnyAuthenticatedUser = users.some(
        (u) => u.uid === ANY_AUTHENTICATED_UID
      )
      if (!hasAnyAuthenticatedUser && !anyAuthenticatedSharingDisabled) {
        users.push({
          uid: ANY_AUTHENTICATED_UID,
          userClass: 'any-authenticated-user',
          rights: {},
          permissions: [],
          applyToSubfolders: false,
        })
      }

      setLocalUsers(users)
    }
  }, [data, anyAuthenticatedSharingDisabled])

  React.useEffect(() => {
    if (!open) {
      setExpandedUid(null)
    }
  }, [open])

  const currentUserEmail = mainAccount?.identities.find(
    (id) => id.isDefault
  )?.mail

  const isAlreadyShared = ({ uid, email }: SharePickedUser): boolean =>
    localUsers.some(
      (u) =>
        u.uid.toLowerCase() === uid.toLowerCase() ||
        u.c_email?.toLowerCase() === email.toLowerCase()
    )

  const handleAddUser = ({ uid, email }: SharePickedUser): void => {
    const newUser: FolderShareUser = {
      uid,
      c_email: email,
      userClass: 'normal-user',
      rights: {},
      permissions: [],
      applyToSubfolders: false,
    }

    setLocalUsers((prev) => [...prev, newUser])
    setExpandedUid(uid)
  }

  const announceRemoved = useAnnounceRemoved()
  const listRef = useListFocus<HTMLDivElement>()

  const handleRemoveUser = (uid: string): void => {
    const removed = localUsers.find((u) => u.uid === uid)
    announceRemoved(removed?.c_email ?? uid)
    setLocalUsers((prev) => prev.filter((u) => u.uid !== uid))
    setExpandedUid((prev) => (prev === uid ? null : prev))
  }

  const handlePermissionsChange = (
    uid: string,
    next: UserPermissionsChange
  ): void => {
    setLocalUsers((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, ...next } : u))
    )
  }

  const handleApplyToSubfoldersChange = (
    uid: string,
    applyToSubfolders: boolean
  ): void => {
    setLocalUsers((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, applyToSubfolders } : u))
    )
  }

  const handleSave = async (): Promise<void> => {
    try {
      await setFolderShare({
        accountId,
        folderPath,
        users: localUsers,
      }).unwrap()
      onOpenChange(false)
    } catch {
      // Error handled by createApiNotificationHandler
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] min-h-125 max-w-[calc(100vw-2rem)] flex-col overflow-hidden sm:max-w-2xl">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-4 w-4 shrink-0" />
            {t('folders.actions.sharing.title.string')}{' '}
            <span className="text-muted-foreground font-normal">
              {folderName}
            </span>
          </DialogTitle>
          <DialogDescription>
            {t('folders.actions.sharing.description.string', {
              folder: folderName,
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 flex min-h-0 flex-1 flex-col gap-4">
          {/* User list */}
          <div className="min-h-50 flex-1 overflow-y-auto pr-1">
            {isLoading ? (
              <LoadingRegion immediate>
                <SkeletonList rows={3} meta rowClassName="px-0 py-2" />
              </LoadingRegion>
            ) : localUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                <Users className="text-muted-foreground h-10 w-10" />
                <p className="text-muted-foreground text-sm">
                  {t('folders.actions.sharing.noUsers.string')}
                </p>
              </div>
            ) : (
              <div ref={listRef} className="space-y-1">
                {[...localUsers]
                  .sort(
                    (a, b) =>
                      (a.uid === ANY_AUTHENTICATED_UID ? 1 : 0) -
                      (b.uid === ANY_AUTHENTICATED_UID ? 1 : 0)
                  )
                  .map((user) => {
                    const isCurrentUser =
                      currentUserEmail !== undefined &&
                      (user.uid === currentUserEmail ||
                        user.c_email === currentUserEmail)
                    const isPublic = user.userClass === 'public-user'
                    const isAnyAuthenticated =
                      user.uid === ANY_AUTHENTICATED_UID
                    const isExpanded = expandedUid === user.uid

                    return (
                      <div
                        key={user.uid}
                        data-focus-item={user.uid}
                        className="border-b last:border-b-0"
                      >
                        <div className="flex w-full items-center gap-3">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            className="flex min-w-0 flex-1 items-center gap-3 py-2.5 text-left"
                            onClick={() =>
                              setExpandedUid((prev) =>
                                prev === user.uid ? null : user.uid
                              )
                            }
                          >
                            <Avatar className="h-9 w-9 shrink-0">
                              <AvatarFallback className="text-xs">
                                {isAnyAuthenticated ? (
                                  <Users className="h-4 w-4" />
                                ) : (
                                  getInitials(user.c_email ?? user.uid)
                                )}
                              </AvatarFallback>
                            </Avatar>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-sm leading-none font-medium">
                                  {isAnyAuthenticated
                                    ? t(
                                        'folders.actions.sharing.anyAuthenticatedUser.label.string'
                                      )
                                    : (user.c_email ?? user.uid)}
                                </span>
                                {isCurrentUser && (
                                  <Badge
                                    variant="secondary"
                                    className="shrink-0 text-xs"
                                  >
                                    {t(
                                      'folders.actions.sharing.badge.you.string'
                                    )}
                                  </Badge>
                                )}
                                {isPublic && (
                                  <Badge
                                    variant="outline"
                                    className="shrink-0 text-xs"
                                  >
                                    {t(
                                      'folders.actions.sharing.badge.public.string'
                                    )}
                                  </Badge>
                                )}
                              </div>
                            </div>

                            <ChevronDown
                              className={`text-muted-foreground h-4 w-4 shrink-0 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {!isAnyAuthenticated && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="text-destructive hover:text-destructive h-8 w-8 shrink-0"
                                      disabled={isCurrentUser}
                                      onClick={() => handleRemoveUser(user.uid)}
                                      aria-label={t(
                                        'folders.actions.sharing.removeUser.label.string',
                                        {
                                          name: user.c_email ?? user.uid,
                                        }
                                      )}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </span>
                                </TooltipTrigger>
                                {isCurrentUser && (
                                  <TooltipContent>
                                    {t(
                                      'folders.actions.sharing.removeUser.tooltip.string'
                                    )}
                                  </TooltipContent>
                                )}
                              </Tooltip>
                            </TooltipProvider>
                          )}
                        </div>

                        {isExpanded && (
                          <div className="max-h-150 overflow-y-auto pr-3">
                            <UserPermissionsEditor
                              rights={user.rights}
                              onChange={(next) =>
                                handlePermissionsChange(user.uid, next)
                              }
                              applyToSubfolders={
                                user.applyToSubfolders ?? false
                              }
                              onApplyToSubfoldersChange={(checked) =>
                                handleApplyToSubfoldersChange(user.uid, checked)
                              }
                              disabled={isCurrentUser}
                            />
                          </div>
                        )}
                      </div>
                    )
                  })}
              </div>
            )}
          </div>

          {allowAddUsers && (
            <>
              <Separator />

              {/* Add user section */}
              <ShareUserPicker
                label={t('folders.actions.sharing.addUser.label.string')}
                placeholder={t(
                  'folders.actions.sharing.addUser.searchPlaceholder.string'
                )}
                loadingLabel={t(
                  'folders.actions.sharing.addUser.loading.string'
                )}
                duplicateError={t(
                  'folders.actions.sharing.addUser.error.duplicate.string'
                )}
                isDuplicate={isAlreadyShared}
                onAdd={handleAddUser}
              />
            </>
          )}
        </div>

        <DialogFooter className="mt-4 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            {t('folders.actions.sharing.cancel.string')}
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isSaving || isLoading}
          >
            {isSaving ? <Spinner /> : t('folders.actions.sharing.save.string')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
