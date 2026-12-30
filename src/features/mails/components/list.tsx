import type { MailDragSource } from '@/components/dnd/types'
import { TooltipProvider } from '@/components/ui/tooltip'
import {
  clearSelectedMails,
  setSelectedMails,
} from '@/features/mails/store/mail-layout-slice'
import { useOpenMailFromList } from '@/features/offline/hooks/use-open-mail-from-list'
import { useListFocus } from '@/hooks/use-list-focus'
import { useIsMobile } from '@/hooks/use-mobile'
import { announce } from '@/lib/a11y/announcer'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import type { RootState } from '@/lib/redux/store'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { useParams, usePathname } from 'next/navigation'
import React, { useCallback, useEffect, useMemo } from 'react'
import { useFolderPermissionsResolver } from '../hooks/use-folder-permissions'
import { useIsMailOpen } from '../hooks/use-is-mail-open'
import { useMailBatchActions } from '../hooks/use-mail-batch-actions'
import { useMailItemActions } from '../hooks/use-mail-item-actions'
import { useMailListKeyboard } from '../hooks/use-mail-list-keyboard'
import type { ImapMessagesList } from '../mails-types'
import { useGetFoldersQuery } from '../store/mails-api'
import {
  findFolderByPath,
  isJunkFolderPath,
} from '../utils/find-folder-by-path'
import { folderPathFromParams } from '../utils/folder-path-from-params'
import { getFolderPermissions } from '../utils/folder-permissions'
import { mailListFocus } from '../utils/mail-list-focus'
import ListItem from './list-item'
import ListItemClassic from './list-item-classic'
import ListLoadingOverlay from './list-loading-overlay'
import MailListDraggable from './mail-list-draggable'
import MailListLoadingSkeleton from './skeletons/list-loading-skeleton'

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
  const tAnnounce = useTranslations('ANNOUNCEMENTS.mail')
  const { folder, account } = useParams()
  const isMailOpen = useIsMailOpen()
  const pathname = usePathname()
  const listRef = useListFocus<HTMLUListElement>({
    memory: mailListFocus,
    hasOpenItem: isMailOpen,
    target: 'a[href]',
  })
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
      const { seen } = item
      void toggleRead(id, seen, item.folder ?? folderStr).then(() =>
        announce(
          seen
            ? tAnnounce('marked_unread.string', { count: 1 })
            : tAnnounce('marked_read.string', { count: 1 })
        )
      )
    },
    [items, toggleRead, folderStr, tAnnounce]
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
      void deleteMail(id, folderOf(id)).then((isDeleted) => {
        if (isDeleted) announce(tAnnounce('deleted.string'))
      })
    },
    [deleteMail, folderOf, tAnnounce]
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

  const folderById = useMemo(
    () =>
      Object.fromEntries(
        items.map((item) => [String(item.id), item.folder ?? folderStr])
      ),
    [items, folderStr]
  )
  const { batchDelete } = useMailBatchActions({
    accountId: accountIdStr,
    folder: folderStr,
    folderById,
  })

  // Reset selection when folder changes
  useEffect(() => {
    dispatch(clearSelectedMails())
  }, [folderStr, dispatch])

  const handleCheckboxClick = useCallback(
    (e: React.MouseEvent, item: ImapMessagesList) => {
      e.stopPropagation()
      const id = String(item.id)
      const next = selectedIds.includes(id)
        ? selectedIds.filter((i: string) => i !== id)
        : [...selectedIds, id]
      dispatch(setSelectedMails(next))
    },
    [dispatch, selectedIds]
  )

  const {
    currentId,
    onFocus: handleListFocus,
    onKeyDown: handleListKeyDown,
  } = useMailListKeyboard({
    ids: useMemo(() => items.map((item) => String(item.id)), [items]),
    openId: isMailOpen
      ? decodeURIComponent(pathname.split('/').filter(Boolean).at(-1) ?? '')
      : null,
    selectedIds,
    onSelect: (ids) => dispatch(setSelectedMails(ids)),
    // Like the toolbar: the selected mails when there are any.
    onDelete: (id) => {
      const ids = selectedIds.length > 0 ? selectedIds : [id]
      const mails = items.filter((m) => ids.includes(String(m.id)))
      if (!mails.length || !mails.every((m) => permissionsOf(m).canDelete)) {
        return
      }
      if (selectedIds.length === 0) {
        handleDelete(id)
        return
      }
      void batchDelete(ids).then((isDeleted) => {
        if (isDeleted) {
          announce(tAnnounce('deleted_many.string', { count: ids.length }))
        }
        dispatch(clearSelectedMails())
      })
    },
  })

  if (isLoading) return <MailListLoadingSkeleton />

  return (
    <TooltipProvider delayDuration={300}>
      <section
        aria-label={t('list_region.string')}
        className="animate-content-in flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded"
      >
        {!hideToolbar && (
          <div className="text-foreground flex min-w-0 shrink-0 flex-row flex-wrap items-center justify-between gap-y-1">
            <span className="text-muted-foreground hidden text-sm md:inline-block" />
          </div>
        )}
        <div className="relative flex min-h-0 flex-1 flex-col">
          {isRefreshing && <ListLoadingOverlay />}
          <ul
            ref={listRef}
            // Takes the focus once its last message is gone.
            tabIndex={-1}
            aria-label={t('list_label.string')}
            onFocus={handleListFocus}
            onKeyDown={handleListKeyDown}
            className={cn(
              'min-h-0 flex-1 overflow-y-auto rounded outline-hidden transition-opacity',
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
                      tabIndex={String(item.id) === currentId ? 0 : -1}
                      {...actionProps}
                      onOpenMail={openMail}
                    />
                  ) : (
                    <ListItem
                      data={item}
                      onHandleCheckboxClick={handleCheckboxClick}
                      isSelected={selectedIds.includes(String(item.id))}
                      tabIndex={String(item.id) === currentId ? 0 : -1}
                      {...actionProps}
                      onOpenMail={openMail}
                    />
                  )
                return (
                  <li key={item.id} data-focus-item={item.id}>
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
      </section>
    </TooltipProvider>
  )
}

export default MessagesList
