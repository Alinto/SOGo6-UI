'use client'

import { useOpenDraftOnClick } from '@/features/mails/hooks/use-open-draft-on-click'
import type { ImapFolderType } from '@/features/mails/mails-types'
import { isDraftFolderType } from '@/features/mails/utils/folder-type-helpers'
import { withKeptListParams } from '@/features/mails/utils/mail-detail-navigation'
import { Link } from '@/lib/i18n/navigation'
import { cn } from '@/lib/utils'
import { Lock, LockOpen, Paperclip, Star } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import React, { useCallback } from 'react'
import { formatFullDate } from './list-item-utils'

interface MailRowLinkOptions {
  folderType?: ImapFolderType
  mailFolderPath: string
  accountId: string
  mailId: string
  onOpenMail?: (id: string, folder: string) => void | Promise<void>
  shouldIgnoreClick?: () => boolean
}

export function useMailRowLink({
  folderType,
  mailFolderPath,
  accountId,
  mailId,
  onOpenMail,
  shouldIgnoreClick,
}: MailRowLinkOptions) {
  const { openDraftIfNeeded } = useOpenDraftOnClick()
  const searchParams = useSearchParams()
  const href = withKeptListParams(
    `/u/${accountId}/${encodeURIComponent(mailFolderPath)}/${mailId}`,
    searchParams
  )

  const onClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0
      ) {
        return
      }
      if (shouldIgnoreClick?.()) {
        event.preventDefault()
        return
      }
      // preventDefault must run before the first await, or the browser follows href.
      if (onOpenMail || isDraftFolderType(folderType)) {
        event.preventDefault()
      }

      void (async () => {
        const openedDraft = await openDraftIfNeeded({
          folderType,
          folderPath: mailFolderPath,
          accountId,
          mailId,
        })
        if (openedDraft || !onOpenMail) return
        await onOpenMail(String(mailId), mailFolderPath)
      })()
    },
    [
      accountId,
      folderType,
      mailFolderPath,
      mailId,
      onOpenMail,
      openDraftIfNeeded,
      shouldIgnoreClick,
    ]
  )

  return { href, onClick }
}

export function MailRowStatus({
  seen,
  hasAttachment,
  isSigned = false,
  isEncrypted = false,
  priority = null,
  hasEvent = false,
  hasContact = false,
  answered = false,
  forwarded = false,
  deleted = false,
  selected = false,
}: {
  seen: boolean
  hasAttachment: boolean
  isSigned?: boolean
  isEncrypted?: boolean
  priority?: 'high' | 'highest' | null
  hasEvent?: boolean
  hasContact?: boolean
  answered?: boolean
  forwarded?: boolean
  deleted?: boolean
  selected?: boolean
}) {
  const t = useTranslations('MAILS_LIST')
  return (
    <>
      {!seen && <span className="sr-only">{t('row.unread.string')}</span>}
      {hasAttachment && (
        <span className="sr-only">{t('row.attachment.string')}</span>
      )}
      {isEncrypted && (
        <span className="sr-only">{t('row.encrypted.string')}</span>
      )}
      {isSigned && !isEncrypted && (
        <span className="sr-only">{t('row.signed.string')}</span>
      )}
      {priority === 'highest' && (
        <span className="sr-only">{t('priority.highest.string')}</span>
      )}
      {priority === 'high' && (
        <span className="sr-only">{t('priority.high.string')}</span>
      )}
      {hasEvent && (
        <span className="sr-only">{t('row.invitation.string')}</span>
      )}
      {hasContact && <span className="sr-only">{t('row.contact.string')}</span>}
      {answered && <span className="sr-only">{t('row.replied.string')}</span>}
      {forwarded && (
        <span className="sr-only">{t('row.forwarded.string')}</span>
      )}
      {deleted && <span className="sr-only">{t('row.deleted.string')}</span>}
      {selected && <span className="sr-only">{t('row.selected.string')}</span>}
    </>
  )
}

/**
 * Full date of the mail, in the name of the row's link. The short date shown
 * is hidden from screen readers: it goes away when the row has the focus.
 */
export function MailRowDate({ date }: { date: string }) {
  const fullDate = formatFullDate(date, useLocale())
  if (!fullDate) return null
  return (
    <time dateTime={date} className="sr-only">
      {fullDate}
    </time>
  )
}

/**
 * Row icons: paperclip for real attachments, lock for an encrypted mail,
 * open lock for a signed one (signature parts are not attachments).
 * Decorative: MailRowStatus gives the screen-reader text.
 */
export function MailRowIcons({
  hasAttachment,
  isSigned = false,
  isEncrypted = false,
  className,
}: {
  hasAttachment: boolean
  isSigned?: boolean
  isEncrypted?: boolean
  className?: string
}) {
  const LockIcon = isEncrypted ? Lock : isSigned ? LockOpen : null
  if (!hasAttachment && !LockIcon) return null
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1', className)}>
      {hasAttachment && <Paperclip className="h-4 w-4" aria-hidden />}
      {LockIcon && <LockIcon className="h-4 w-4" aria-hidden />}
    </span>
  )
}

export function MailFlagButton({
  flagged,
  onToggle,
  disabled = false,
  className,
  iconClassName,
  tabIndex,
}: {
  flagged: boolean
  onToggle: () => void
  disabled?: boolean
  className?: string
  iconClassName?: string
  tabIndex?: number
}) {
  const tBar = useTranslations('MAILS_COMMONS.mail_display.action-bar')
  return (
    <button
      type="button"
      tabIndex={tabIndex}
      aria-pressed={flagged}
      aria-label={
        flagged
          ? tBar('unmark_important.string')
          : tBar('mark_important.string')
      }
      disabled={disabled}
      className={cn('order-2 inline-flex shrink-0 items-center', className)}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        if (!disabled) onToggle()
      }}
    >
      <Star
        aria-hidden
        strokeWidth={1.75}
        className={cn(
          // scale instead of width/height: the row does not move on hover.
          'h-4 w-4 transition-transform duration-200 hover:scale-125',
          flagged
            ? 'fill-star text-star-stroke'
            : 'text-muted-foreground hover:text-foreground fill-transparent',
          disabled ? 'cursor-default' : 'cursor-pointer',
          iconClassName
        )}
      />
    </button>
  )
}

export const MailRowAnchor = Link
