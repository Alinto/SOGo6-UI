import { Separator } from '@/components/ui/separator'
import { TooltipWrapper } from '@/components/ui/tooltip'
import MailListItemCheckbox from '@/features/mails/components/mail-list-item-checkbox'
import MailFolderLabel from '@/features/mails/components/mail/mail-folder-label'
import MailListLabels from '@/features/mails/components/mail/mail-list-labels'
import SenderAvatar from '@/features/mails/components/sender-avatar'
import { useCurrentFolder } from '@/features/mails/hooks/use-current-folder'
import { useMailFolderLabel } from '@/features/mails/hooks/use-mail-folder-label'
import { MAIL_PRIORITY_HIGHEST } from '@/features/mails/store/mail-compose-slice'
import { folderPathFromParams } from '@/features/mails/utils/folder-path-from-params'
import { getMailPermissions } from '@/features/mails/utils/folder-permissions'
import { getListDisplayContact } from '@/features/mails/utils/folder-type-helpers'
import { cn } from '@/lib/utils'
import { Calendar, ChevronsUp, Forward, Reply, User } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import React, { memo, useCallback, useRef } from 'react'
import { ImapMessagesList } from '../mails-types'
import { useMailActionMutation, useMoveToTrashMutation } from '../store'
import { formatDate } from './list-item-utils'
import {
  MailFlagButton,
  MailRowAnchor,
  MailRowDate,
  MailRowIcons,
  MailRowStatus,
  useMailRowLink,
} from './mail-row-link'
import SwipeableMailItem from './swipeable-mail-item'

interface ListItemMobileProps {
  data: ImapMessagesList
  isSelected: boolean
  /** Of the link and the buttons: only the current row is a tab stop. */
  tabIndex?: number
  onHandleCheckboxClick: (_e: React.MouseEvent, _item: ImapMessagesList) => void
  onOpenMail?: (id: string, folder: string) => void | Promise<void>
  onDelete?: (id: string) => void
}

const ListItemMobile: React.FC<ListItemMobileProps> = ({
  data,
  isSelected,
  tabIndex,
  onHandleCheckboxClick,
  onOpenMail,
  onDelete: onDeleteOverride,
}) => {
  const t = useTranslations('MAILS_LIST')
  const locale = useLocale()
  const tYesterday = () => t('time.yesterday.string')
  const { account, folder } = useParams()
  const accountString = Array.isArray(account) ? account[0] : (account ?? '')
  const folderString = folderPathFromParams(
    folder as string | string[] | undefined
  )
  // Search results can span multiple folders; data.folder carries the mail's
  // actual folder in that case, falling back to the route folder otherwise.
  const mailFolderPath = data.folder ?? folderString
  const [onDelete] = useMoveToTrashMutation()
  const [mailAction] = useMailActionMutation()
  const { folderType, folder: mailFolder } = useCurrentFolder(
    mailFolderPath,
    accountString
  )
  const { canMarkRead, canWriteFlags } = getMailPermissions(
    data.rights,
    mailFolder
  )
  const folderLabel = useMailFolderLabel(data, mailFolderPath, folderType)
  const { id, from, flagged, hasAttachment } = data
  const showHighPriority = data.priority <= 2
  const priorityTitle =
    data.priority === MAIL_PRIORITY_HIGHEST
      ? t('priority.highest.string')
      : t('priority.high.string')
  const showSnippet = data.snippet.trim().length > 0
  const hasEventType = data.mailType.includes('event')
  const hasContactType = data.mailType.includes('contact')
  const displayName = getListDisplayContact(data, folderType)
  const containerRef = useRef<HTMLDivElement>(null)
  const isSelectedClass = isSelected ? 'bg-primary/20' : ''
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isSwipingRef = useRef(false)
  const ignoreRowClick = useCallback(() => isSwipingRef.current, [])
  const { href, onClick } = useMailRowLink({
    folderType,
    mailFolderPath,
    accountId: accountString,
    mailId: id,
    onOpenMail,
    shouldIgnoreClick: ignoreRowClick,
  })

  const handleLongPress = () => {
    // Don't trigger long press if swiping
    if (isSwipingRef.current) return
    const mockEvent = new MouseEvent('click', { bubbles: true })
    onHandleCheckboxClick(mockEvent as unknown as React.MouseEvent, data)
  }

  const handleTouchStart = () => {
    longPressTimerRef.current = setTimeout(() => {
      handleLongPress()
    }, 200)
  }

  const handleTouchMove = (_e: React.TouchEvent) => {
    // If touch move is detected, cancel long press
    // This prevents long press from triggering during slow swipes
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  const handleTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  const handleSwipeStart = useCallback(() => {
    isSwipingRef.current = true
    // Cancel any pending long press
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }, [])

  const handleSwipeEnd = useCallback(() => {
    isSwipingRef.current = false
  }, [])

  const handleDelete = useCallback(() => {
    if (onDeleteOverride) {
      onDeleteOverride(id)
      return
    }
    onDelete({
      folder: mailFolderPath,
      mailId: id,
      accountId: accountString || '0',
    })
  }, [id, onDelete, onDeleteOverride, mailFolderPath, accountString])

  const handleMarkAsSeen = useCallback(() => {
    if (onDeleteOverride || data.seen || !canMarkRead) return
    mailAction({
      accountId: accountString || '0',
      folder: mailFolderPath,
      mailId: id,
      action: 'tag',
      data: ['\\Seen'],
    })
  }, [
    data.seen,
    mailAction,
    accountString,
    mailFolderPath,
    id,
    onDeleteOverride,
    canMarkRead,
  ])

  const handleToggleFlag = useCallback(() => {
    if (!canWriteFlags) return
    mailAction({
      accountId: accountString || '0',
      folder: mailFolderPath,
      mailId: id,
      action: flagged ? 'untag' : 'tag',
      data: ['\\Flagged'],
    })
  }, [flagged, mailAction, accountString, mailFolderPath, id, canWriteFlags])

  return (
    <>
      <SwipeableMailItem
        onDelete={handleDelete}
        onMarkAsSeen={handleMarkAsSeen}
        onSwipeStart={handleSwipeStart}
        onSwipeEnd={handleSwipeEnd}
        disabled={isSelected || !onDeleteOverride}
      >
        <div className="relative overflow-hidden rounded">
          {/* Mobile content */}
          <div
            ref={containerRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className={cn(
              'flex cursor-pointer flex-col gap-1 p-2 transition-transform duration-75 select-none',
              isSelectedClass,
              data.seen ? '' : 'font-semibold',
              data.deleted && 'opacity-60'
            )}
          >
            <div className="flex min-w-0 flex-row items-start gap-2">
              {/* Avatar on the left */}
              {isSelected && (
                <MailListItemCheckbox
                  tabIndex={tabIndex}
                  isSelected={isSelected}
                  data={data}
                  onHandleCheckboxClick={onHandleCheckboxClick}
                  checkboxClassName="h-7 w-7"
                  wrapperClassName="order-1"
                />
              )}
              <span
                className={cn(
                  'order-1 flex h-10 w-10 shrink-0 items-center justify-center',
                  isSelected ? 'hidden' : ''
                )}
              >
                <SenderAvatar name={from.name} email={from.email} size="md" />
              </span>
              <MailRowAnchor
                href={href}
                tabIndex={tabIndex}
                onClick={onClick}
                className="order-3 flex min-w-0 flex-1 flex-col gap-1"
              >
                <div className="flex min-w-0 flex-row items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-1 flex-row items-center gap-1">
                    <div
                      className={`text-md min-w-0 truncate select-none ${data.seen ? 'text-muted-foreground' : 'font-semibold'}`}
                    >
                      {displayName}
                    </div>
                    {folderLabel && (
                      <MailFolderLabel name={folderLabel} type={folderType} />
                    )}
                  </div>
                  <span
                    aria-hidden
                    className="text-muted-foreground shrink-0 text-sm tabular-nums select-none"
                  >
                    <MailRowIcons
                      hasAttachment={hasAttachment}
                      isSigned={data.isSigned}
                      isEncrypted={data.isEncrypted}
                      className="mr-2 align-text-bottom"
                    />
                    {formatDate(data.date, locale, undefined, tYesterday)}
                  </span>
                </div>
                <div className="flex flex-row items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div
                      className={`flex min-w-0 items-center gap-1 select-none ${data.seen ? 'text-muted-foreground' : 'font-semibold'}`}
                    >
                      {showHighPriority && (
                        <TooltipWrapper content={priorityTitle} side="top">
                          <ChevronsUp
                            className="text-warning h-4 w-4 shrink-0"
                            aria-hidden
                          />
                        </TooltipWrapper>
                      )}
                      {hasEventType && (
                        <Calendar
                          className="text-muted-foreground h-4 w-4 shrink-0"
                          aria-hidden
                        />
                      )}
                      {hasContactType && (
                        <User
                          className="text-muted-foreground h-4 w-4 shrink-0"
                          aria-hidden
                        />
                      )}
                      {data.answered && (
                        <Reply
                          className="text-muted-foreground h-4 w-4 shrink-0"
                          aria-hidden
                        />
                      )}
                      {data.forwarded && (
                        <Forward
                          className="text-muted-foreground h-4 w-4 shrink-0"
                          aria-hidden
                        />
                      )}
                      <span
                        className={cn(
                          'min-w-0 shrink truncate',
                          data.deleted && 'line-through'
                        )}
                      >
                        {data.subject}
                      </span>
                      <MailRowStatus
                        seen={data.seen}
                        hasAttachment={hasAttachment}
                        isSigned={data.isSigned}
                        isEncrypted={data.isEncrypted}
                        priority={
                          showHighPriority
                            ? data.priority === MAIL_PRIORITY_HIGHEST
                              ? 'highest'
                              : 'high'
                            : null
                        }
                        hasEvent={hasEventType}
                        hasContact={hasContactType}
                        answered={data.answered}
                        forwarded={data.forwarded}
                        deleted={data.deleted}
                        selected={isSelected}
                      />
                      <MailRowDate date={data.date} />
                      <MailListLabels flags={data.flags} />
                    </div>
                    {showSnippet && (
                      <span className="text-muted-foreground block truncate text-sm select-none">
                        {data.snippet}
                      </span>
                    )}
                  </div>
                </div>
              </MailRowAnchor>
              <MailFlagButton
                tabIndex={tabIndex}
                flagged={flagged}
                disabled={!canWriteFlags}
                onToggle={handleToggleFlag}
                className="order-4 mt-6"
                iconClassName="h-5 w-5 hover:h-5"
              />
            </div>
          </div>
        </div>
      </SwipeableMailItem>
      <Separator className="m-0" />
    </>
  )
}

export default memo(ListItemMobile)
