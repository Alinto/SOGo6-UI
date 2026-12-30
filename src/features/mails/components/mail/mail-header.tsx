import { Button } from '@/components/ui/button'
import SenderAvatar from '@/features/mails/components/sender-avatar'
import { useMailReplyActions } from '@/features/mails/hooks/use-mail-reply-actions'
import { useLocale, useTranslations } from 'next-intl'
import { useId, useState } from 'react'
import MailActionsBar from './mail-action-bar'
import { ContactBadge } from './mail-contact-badge'
import { UnsubscribeDialog } from './mail-unsubscribe-dialog'
import { MailHeaderFullProps } from './types'
import { formatMailTime } from './utils'

const MAX_DISPLAY_TO = 5
const MAX_DISPLAY_CC = 5

export default function MailHeader({
  from,
  to,
  cc,
  showUnsubscribeButton,
  date,
  mail,
  mailId,
  folder,
  accountId,
}: MailHeaderFullProps) {
  const t = useTranslations('MAILS_COMMONS')
  const locale = useLocale()
  const labelId = useId()
  const [open, setOpen] = useState(false)
  const [showAllTo, setShowAllTo] = useState(false)
  const [showAllCc, setShowAllCc] = useState(false)
  const { rightActions, handleMailAction } = useMailReplyActions({
    mail,
    mailId,
    folder,
    accountId,
  })

  const totalTo = to.length
  const hiddenTo = totalTo - MAX_DISPLAY_TO
  const displayedTo = showAllTo ? to : to.slice(0, MAX_DISPLAY_TO)

  const hiddenCc = (cc?.length ?? 0) - MAX_DISPLAY_CC
  const displayedCc = showAllCc
    ? (cc ?? [])
    : (cc ?? []).slice(0, MAX_DISPLAY_CC)
  const plusUndisplayElement = '+'

  const formattedTime = formatMailTime(date, locale)
  // Reply is the main action: a labelled button; reply all and forward follow.
  const [replyAction, ...otherReplyActions] = rightActions

  return (
    <div className="mb-3 flex w-full items-start justify-between gap-4">
      {/* Avatar à gauche, aligné en haut */}
      <div className="flex flex-col items-start">
        <SenderAvatar name={from.name} email={from.email} size="md" />
      </div>
      {/* Bloc infos à droite de l'avatar */}
      <div className="flex flex-1 flex-col gap-1">
        <div
          role="group"
          aria-labelledby={`${labelId}-from`}
          className="flex flex-wrap items-center gap-2"
        >
          <span
            id={`${labelId}-from`}
            className="text-muted-foreground w-10 text-sm"
          >
            {t('mail_display.header.from.string')}
          </span>
          <ContactBadge contact={from} />
          {showUnsubscribeButton && (
            <>
              <Button
                variant="ghost"
                className="text-primary h-auto min-w-0 cursor-pointer rounded-full px-2 py-1 text-sm"
                type="button"
                tabIndex={0}
                onClick={() => setOpen(true)}
              >
                {t('mail_display.header.unsubscribe.string')}
              </Button>
              <UnsubscribeDialog
                open={open}
                onOpenChange={setOpen}
                senderName={from.name}
                senderEmail={from.email}
              />
            </>
          )}
        </div>
        {/* To */}
        <div
          role="group"
          aria-labelledby={`${labelId}-to`}
          className="flex flex-wrap items-center gap-2"
        >
          <span
            id={`${labelId}-to`}
            className="text-muted-foreground w-10 text-sm"
          >
            {t('mail_display.header.to.string')}
          </span>
          {displayedTo.map((contact, idx) => (
            <ContactBadge contact={contact} key={contact.email + idx} />
          ))}
          {!showAllTo && hiddenTo > 0 && (
            <Button
              variant="ghost"
              className="bg-muted h-auto min-w-0 cursor-pointer rounded border px-3 py-1 text-xs shadow-none"
              type="button"
              tabIndex={0}
              aria-label={t('mail_display.header.more_recipients.string', {
                count: hiddenTo,
              })}
              onClick={() => setShowAllTo(true)}
            >
              {plusUndisplayElement}
              {hiddenTo}
            </Button>
          )}
        </div>
        {/* CC */}
        {cc?.length > 0 && (
          <div
            role="group"
            aria-labelledby={`${labelId}-cc`}
            className="flex flex-wrap items-center gap-2"
          >
            <span
              id={`${labelId}-cc`}
              className="text-muted-foreground w-10 text-sm"
            >
              {t('mail_display.header.cc.string')}
            </span>
            {displayedCc.map((contact, idx) => (
              <ContactBadge contact={contact} key={contact.email + idx} />
            ))}
            {!showAllCc && hiddenCc > 0 && (
              <Button
                variant="ghost"
                className="bg-muted h-auto min-w-0 cursor-pointer rounded border px-3 py-1 text-xs shadow-none"
                type="button"
                tabIndex={0}
                aria-label={t('mail_display.header.more_recipients.string', {
                  count: hiddenCc,
                })}
                onClick={() => setShowAllCc(true)}
              >
                {plusUndisplayElement}
                {hiddenCc}
              </Button>
            )}
          </div>
        )}
      </div>
      {/* Bloc droit : date & actions */}
      <div className="flex min-w-fit flex-row items-center gap-4">
        <span className="text-muted-foreground text-sm whitespace-nowrap">
          {formattedTime}
        </span>
        {replyAction && (
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              data-testid="mail-action-btn-reply"
              onClick={() => handleMailAction(0, replyAction)}
            >
              {replyAction.icon}
              {replyAction.title}
            </Button>
            <MailActionsBar
              actions={otherReplyActions}
              onAction={(idx, action) => handleMailAction(idx + 1, action)}
            />
          </div>
        )}
      </div>
    </div>
  )
}
