import { TooltipButton } from '@/components/ui/buttons/tooltip-button'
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
import { getListDisplayContact } from '@/features/mails/utils/folder-type-helpers'
import { useAppSelector } from '@/lib/redux/hooks'
import type { RootState } from '@/lib/redux/store'
import { cn } from '@/lib/utils'
import {
  Archive,
  Calendar,
  ChevronsUp,
  Forward,
  Inbox,
  Mail,
  MailOpen,
  Reply,
  ShieldX,
  Trash2,
  User,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import React, { memo } from 'react'
import { ImapMessagesList } from '../mails-types'
import { formatDate, formatFullDate } from './list-item-utils'
import {
  MailFlagButton,
  MailRowAnchor,
  MailRowDate,
  MailRowIcons,
  MailRowStatus,
  useMailRowLink,
} from './mail-row-link'

interface ListItemDesktopProps {
  data: ImapMessagesList
  isSelected: boolean
  /** Of the link and the buttons: only the current row is a tab stop. */
  tabIndex?: number
  onHandleCheckboxClick: (_e: React.MouseEvent, _item: ImapMessagesList) => void
  onToggleRead?: (id: string) => void
  onToggleFlag?: (id: string) => void
  onDelete?: (id: string) => void
  onArchive?: (id: string) => void
  onSpam?: (id: string) => void
  onMoveToInbox?: (id: string) => void
  onOpenMail?: (id: string, folder: string) => void | Promise<void>
}

const ListItemDesktop: React.FC<ListItemDesktopProps> = ({
  data,
  isSelected,
  tabIndex,
  onHandleCheckboxClick,
  onToggleRead,
  onToggleFlag,
  onDelete,
  onArchive,
  onSpam,
  onMoveToInbox,
  onOpenMail,
}) => {
  const t = useTranslations('MAILS_LIST')
  const locale = useLocale()
  const tYesterday = () => t('time.yesterday.string')
  const tBar = useTranslations('MAILS_COMMONS.mail_display.action-bar')
  const { account, folder } = useParams()
  const accountString = Array.isArray(account) ? account[0] : (account ?? '')
  const folderString = folderPathFromParams(
    folder as string | string[] | undefined
  )
  // Search results can span multiple folders; data.folder carries the mail's
  // actual folder in that case, falling back to the route folder otherwise.
  const mailFolderPath = data.folder ?? folderString
  const { folderType } = useCurrentFolder(mailFolderPath, accountString)
  const folderLabel = useMailFolderLabel(data, mailFolderPath, folderType)
  const { id, from, flagged, hasAttachment } = data
  const isSelectedClass = isSelected ? 'bg-primary/20' : ''
  const showHighPriority = data.priority <= 2
  const priorityTitle =
    data.priority === MAIL_PRIORITY_HIGHEST
      ? t('priority.highest.string')
      : t('priority.high.string')
  const isCompact = useAppSelector(
    (state: RootState) => state.mailLayout?.density === 'compact'
  )
  const showSnippet = !isCompact && data.snippet.trim().length > 0
  const hasEventType = data.mailType.includes('event')
  const hasContactType = data.mailType.includes('contact')
  const displayName = getListDisplayContact(data, folderType)
  const hasHoverActions = Boolean(
    onToggleRead || onDelete || onArchive || onSpam || onMoveToInbox
  )
  const { href, onClick } = useMailRowLink({
    folderType,
    mailFolderPath,
    accountId: accountString,
    mailId: id,
    onOpenMail,
  })

  return (
    <>
      <div
        className={cn(
          'group hover:bg-secondary flex cursor-pointer flex-row items-center gap-2 pr-3 pl-1 text-sm transition-colors duration-75',
          isCompact ? 'min-h-10 py-1' : 'min-h-12 py-2',
          isSelectedClass,
          data.seen ? '' : 'font-semibold',
          data.deleted && 'opacity-60'
        )}
      >
        <MailRowAnchor
          href={href}
          tabIndex={tabIndex}
          onClick={onClick}
          className="order-3 flex min-w-0 flex-1 items-center gap-2"
        >
          <div className="flex w-44 min-w-0 shrink-0 items-center gap-1 lg:w-56">
            <span
              className={cn(
                'min-w-0 truncate',
                data.seen ? 'font-normal' : 'font-semibold'
              )}
            >
              {displayName}
            </span>
            {folderLabel && (
              <MailFolderLabel name={folderLabel} type={folderType} />
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div
              className={cn(
                'flex min-w-0 items-center gap-1',
                data.seen ? 'font-normal' : 'font-semibold'
              )}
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
              <span className="text-muted-foreground block truncate text-xs font-normal">
                {data.snippet}
              </span>
            )}
          </div>
        </MailRowAnchor>

        {/* Unread dot: a second cue besides the bold text (sr text in MailRowStatus). */}
        <span
          aria-hidden
          className={cn(
            'order-0 size-2 shrink-0 rounded-full',
            data.seen ? 'bg-transparent' : 'bg-unread'
          )}
        />

        <MailListItemCheckbox
          tabIndex={tabIndex}
          isSelected={isSelected}
          data={data}
          onHandleCheckboxClick={onHandleCheckboxClick}
          wrapperClassName={
            isSelected
              ? 'order-1 flex'
              : 'order-1 hidden group-hover:flex group-focus-within:flex'
          }
        />

        <span
          className={cn(
            'order-1 flex h-8 w-8 shrink-0 items-center justify-center',
            isSelected
              ? 'hidden'
              : 'group-focus-within:hidden group-hover:hidden'
          )}
        >
          <SenderAvatar name={from.name} email={from.email} />
        </span>

        <MailFlagButton
          tabIndex={tabIndex}
          flagged={flagged}
          onToggle={() => onToggleFlag?.(data.id)}
        />

        <span
          aria-hidden
          title={formatFullDate(data.date, locale)}
          className={cn(
            'order-4 flex w-36 shrink-0 items-center justify-end gap-2 text-xs whitespace-nowrap tabular-nums',
            data.seen
              ? 'text-muted-foreground font-normal'
              : 'text-foreground font-semibold',
            hasHoverActions && 'group-focus-within:hidden group-hover:hidden'
          )}
        >
          <MailRowIcons
            hasAttachment={hasAttachment}
            isSigned={data.isSigned}
            isEncrypted={data.isEncrypted}
          />
          {formatDate(data.date, locale, undefined, tYesterday)}
        </span>

        {hasHoverActions ? (
          <div className="order-4 hidden w-36 shrink-0 items-center justify-end gap-1 font-normal group-focus-within:flex group-hover:flex">
            {onToggleRead ? (
              <TooltipButton
                tabIndex={tabIndex}
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                tooltipSide="top"
                tooltip={
                  data.seen
                    ? t('actions.mark_as_unread.string')
                    : t('actions.mark_as_read.string')
                }
                onClick={(e) => {
                  e.stopPropagation()
                  onToggleRead(data.id)
                }}
              >
                {data.seen ? <MailOpen size={16} /> : <Mail size={16} />}
              </TooltipButton>
            ) : null}

            {onDelete ? (
              <TooltipButton
                tabIndex={tabIndex}
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                tooltipSide="top"
                tooltip={t('actions.delete.string')}
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete(data.id)
                }}
              >
                <Trash2 size={16} />
              </TooltipButton>
            ) : null}

            {onArchive ? (
              <TooltipButton
                tabIndex={tabIndex}
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                tooltipSide="top"
                tooltip={t('actions.archive.string')}
                onClick={(e) => {
                  e.stopPropagation()
                  onArchive(data.id)
                }}
              >
                <Archive size={16} />
              </TooltipButton>
            ) : null}

            {onMoveToInbox ? (
              <TooltipButton
                tabIndex={tabIndex}
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                tooltipSide="top"
                tooltip={tBar('report_not_spam.string')}
                onClick={(e) => {
                  e.stopPropagation()
                  onMoveToInbox(data.id)
                }}
              >
                <Inbox size={16} />
              </TooltipButton>
            ) : null}
            {onSpam ? (
              <TooltipButton
                tabIndex={tabIndex}
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                tooltipSide="top"
                tooltip={tBar('report_spam.string')}
                onClick={(e) => {
                  e.stopPropagation()
                  onSpam(data.id)
                }}
              >
                <ShieldX size={16} />
              </TooltipButton>
            ) : null}
          </div>
        ) : null}
      </div>
      <Separator className="m-0" />
    </>
  )
}

export default memo(ListItemDesktop)
