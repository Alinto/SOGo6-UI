import type { MailDragSource } from '@/components/dnd/types'
import { TooltipProvider } from '@/components/ui/tooltip'
import {
  clearSelectedMails,
  setSelectedMails,
} from '@/features/mails/store/mail-layout-slice'
import { useOpenMailFromList } from '@/features/offline/hooks/use-open-mail-from-list'
import { useIsMobile } from '@/hooks/use-mobile'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import type { RootState } from '@/lib/redux/store'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import React, { useCallback, useEffect, useMemo } from 'react'
import { useFolderPermissionsResolver } from '../hooks/use-folder-permissions'
import { useMailItemActions } from '../hooks/use-mail-item-actions'
import type { ImapMessagesList } from '../mails-types'
import { useGetFoldersQuery } from '../store/mails-api'
import {
  findFolderByPath,
  isJunkFolderPath,
} from '../utils/find-folder-by-path'
import { folderPathFromParams } from '../utils/folder-path-from-params'
import { getFolderPermissions } from '../utils/folder-permissions'
import ListItem from './list-item'
import ListItemClassic from './list-item-classic'
import ListLoadingOverlay from './list-loading-overlay'
import MailListDraggable from './mail-list-draggable'
import AddressBookListSkeleton from './skeletons/skeleton'

interface MessagesListProps {
  items: ImapMessagesList[]
  // Pagination metadata is rendered by ListToolbar (ListPagination), not here.
  // These props are kept for callers that surface pagination outside the list.
  total?: number
  page?: number
  totalPages?: number
  hasNextPage?: boolean
  hasPreviousPage?: boolean
  isLoading: boolean
  /** A reload asked by the user (Refresh, folder change) is in flight. */
  isRefreshing?: boolean
  type?: 'classic' | 'modern'
  hideToolbar?: boolean
}

const MessagesList: React.FC<MessagesListProps> = ({
  items,
  isLoading,
  isRefreshing = false,
  type,
  hideToolbar = false,
}) => {
  const t = useTranslations('MAILS_LIST')
  const isMobile = useIsMobile()
  const dispatch = useAppDispatch()
  const { folder, account } = useParams()
  const accountIdStr = (Array.isArray(account) ? account[0] : account) ?? '0'
  const folderStr = folderPathFromParams(
    folder as string | string[] | undefined
  )

  const {
    deleteMail,
    toggleRead,
    toggleFlag,
    archiveMail,
    markSpam,
    markHam,
    isJunk,
    folderType,
  } = useMailItemActions({
    accountId: accountIdStr,
    folder: folderStr,
  })

  const { data: folders } = useGetFoldersQuery({ accountId: accountIdStr })

  // Search results can span folders (each result carries its own `folder`):
  // every row action must target the mail's real folder, not the route's.
  const folderOf = useCallback(
    (id: string) =>
      items.find((m) => String(m.id) === String(id))?.folder ?? folderStr,
    [items, folderStr]
  )

  const handleToggleRead = useCallback(
    (id: string) => {
      const item = items.find((m) => String(m.id) === String(id))
      if (!item) return
      void toggleRead(id, item.seen, item.folder ?? folderStr)
    },
    [items, toggleRead, folderStr]
  )

  const handleToggleFlag = useCallback(
    (id: string) => {
      const item = items.find((m) => String(m.id) === String(id))
      if (!item) return
      void toggleFlag(id, item.flagged, item.folder ?? folderStr)
    },
    [items, toggleFlag, folderStr]
  )

  const handleDelete = useCallback(
    (id: string) => {
      void deleteMail(id, folderOf(id))
    },
    [deleteMail, folderOf]
  )

  const handleArchive = useCallback(
    (id: string) => {
      void archiveMail(id, undefined, folderOf(id))
    },
    [archiveMail, folderOf]
  )

  const handleSpam = useCallback(
    (id: string) => {
      void markSpam(id, folderOf(id))
    },
    [markSpam, folderOf]
  )

  const handleMoveToInbox = useCallback(
    (id: string) => {
      void markHam(id, folderOf(id))
    },
    [markHam, folderOf]
  )

  const { openMail } = useOpenMailFromList()
  const permissionsResolver = useFolderPermissionsResolver(accountIdStr)

  const selectedIds = useAppSelector(
    (state: RootState) => state.mailLayout.selectedMailIds
  )

  // Rights sent with the mail win over those of its folder in the tree
  // (which grants nothing while the tree is loading).
  const permissionsOf = useCallback(
    (item: ImapMessagesList) =>
      item.rights
        ? getFolderPermissions(item.rights)
        : permissionsResolver.forFolder(item.folder ?? folderStr),
    [permissionsResolver, folderStr]
  )

  // Source folder of every listed mail: a dragged selection is sent to the
  // server folder by folder (see resolveMailFolderDrop).
  const dragSources = useMemo(() => {
    const sources: Record<string, MailDragSource> = {}
    for (const item of items) {
      const itemFolder = item.folder ?? folderStr
      sources[String(item.id)] = {
        folder: itemFolder,
        folderType:
          itemFolder === folderStr
            ? folderType
            : findFolderByPath(folders ?? [], itemFolder)?.type,
        canMoveOut: permissionsOf(item).canMoveOut,
      }
    }
    return sources
  }, [items, folderStr, folderType, folders, permissionsOf])

  // Reset selection when folder changes
  useEffect(() => {
    dispatch(clearSelectedMails())
  }, [folderStr, dispatch])

  const handleCheckboxClick = (e: React.MouseEvent, item: ImapMessagesList) => {
    e.stopPropagation()
    const id = String(item.id)
    const next = selectedIds.includes(id)
      ? selectedIds.filter((i) => i !== id)
      : [...selectedIds, id]
    dispatch(setSelectedMails(next))
  }

  if (isLoading) {
    return (
      <div className="relative flex min-h-0 w-full flex-1 flex-col">
        {/* The status stays outside the busy region so it is announced. */}
        <div aria-busy="true" className="flex min-h-0 flex-1 flex-col">
          <AddressBookListSkeleton />
        </div>
        <ListLoadingOverlay />
      </div>
    )
  }

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded">
        {!hideToolbar && (
          <div className="text-foreground flex min-w-0 shrink-0 flex-row flex-wrap items-center justify-between gap-y-1">
            <span className="text-muted-foreground hidden text-sm md:inline-block" />
          </div>
        )}
        <div className="relative flex min-h-0 flex-1 flex-col">
          {isRefreshing && <ListLoadingOverlay />}
          <ul
            aria-busy={isRefreshing}
            className={cn(
              'min-h-0 flex-1 overflow-y-auto rounded transition-opacity',
              isMobile && 'pb-12',
              isRefreshing && 'opacity-60'
            )}
          >
            {items.length === 0 && (
              <li className="text-foreground mt-3 flex h-14 items-center justify-center rounded-full text-center">
                {t('no_items.string')}
              </li>
            )}
            {items.length > 0 &&
              items.map((item) => {
                // Search results can span folders: each mail is judged on its own folder.
                const itemFolder = item.folder ?? folderStr
                const itemSource = dragSources[String(item.id)]
                const itemIsJunk =
                  itemFolder === folderStr
                    ? isJunk
                    : isJunkFolderPath(
                        itemFolder,
                        findFolderByPath(folders ?? [], itemFolder)
                      )
                const permissions = permissionsOf(item)
                const onMoveOut = permissions.canMoveOut
                const actionProps = {
                  onToggleRead: permissions.canMarkRead
                    ? handleToggleRead
                    : undefined,
                  onToggleFlag: permissions.canWriteFlags
                    ? handleToggleFlag
                    : undefined,
                  onDelete: permissions.canDelete ? handleDelete : undefined,
                  onArchive: onMoveOut ? handleArchive : undefined,
                  onSpam: itemIsJunk || !onMoveOut ? undefined : handleSpam,
                  onMoveToInbox:
                    itemIsJunk && onMoveOut ? handleMoveToInbox : undefined,
                }
                const listItemComponent =
                  type === 'classic' ? (
                    <ListItemClassic
                      data={item}
                      onHandleCheckboxClick={handleCheckboxClick}
                      isSelected={selectedIds.includes(String(item.id))}
                      {...actionProps}
                      onOpenMail={openMail}
                    />
                  ) : (
                    <ListItem
                      data={item}
                      onHandleCheckboxClick={handleCheckboxClick}
                      isSelected={selectedIds.includes(String(item.id))}
                      {...actionProps}
                      onOpenMail={openMail}
                    />
                  )
                return (
                  <li key={item.id}>
                    {isMobile ? (
                      listItemComponent
                    ) : (
                      <MailListDraggable
                        item={item}
                        accountId={accountIdStr}
                        folder={itemFolder}
                        folderType={itemSource?.folderType}
                        canMoveOut={onMoveOut}
                        selectedIds={selectedIds}
                        sources={dragSources}
                      >
                        {listItemComponent}
                      </MailListDraggable>
                    )}
                  </li>
                )
              })}
          </ul>
        </div>
      </div>
    </TooltipProvider>
  )
}

export default MessagesList
