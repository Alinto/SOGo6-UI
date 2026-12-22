'use client'

import MailActionsBar from '@/features/mails/components/mail/mail-action-bar'
import MailContent from '@/features/mails/components/mail/mail-content'
import MailDetailActionBar from '@/features/mails/components/mail/mail-detail-action-bar'
import { MailDetailError } from '@/features/mails/components/mail/mail-detail-error'
import MailHeader from '@/features/mails/components/mail/mail-header'
import MailHeaderMobile from '@/features/mails/components/mail/mail-header-mobile'
import { MailReturnButton } from '@/features/mails/components/mail/mail-return-button'
import MailSubject from '@/features/mails/components/mail/mail-subject'
import MailSubjectLabels from '@/features/mails/components/mail/mail-subject-labels'
import type { Action } from '@/features/mails/components/mail/types'
import { ActionId } from '@/features/mails/components/mail/types'
import {
  buildAttachmentsUrl,
  parseEmailContact,
} from '@/features/mails/components/mail/utils'
import MailDetailSkeleton from '@/features/mails/components/skeletons/mail-detail-skeleton'
import MailCryptoBanner from '@/features/mails/crypto/components/mail-crypto-banner'
import { useCurrentFolder } from '@/features/mails/hooks/use-current-folder'
import { useMailDetailFolderActions } from '@/features/mails/hooks/use-mail-detail-folder-actions'
import { useMailDetailNavigation } from '@/features/mails/hooks/use-mail-detail-navigation'
import { useMailReplyActions } from '@/features/mails/hooks/use-mail-reply-actions'
import { usePrintMail } from '@/features/mails/hooks/use-print-mail'
import { useGetMailQuery } from '@/features/mails/store/mails-api'
import { folderPathFromParams } from '@/features/mails/utils/folder-path-from-params'
import { rememberOpenMail } from '@/features/mails/utils/mail-list-focus'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useIsMobile } from '@/hooks/use-mobile'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import React, { useEffect, useId } from 'react'

const VisualizationPage: React.FC = () => {
  const t = useTranslations('MAILS_COMMONS.mail_display.action-bar')
  const params = useParams() as {
    account: string
    folder: string | string[]
    mail_id: string
  }
  const { account, mail_id } = params
  const folder = folderPathFromParams(params.folder)
  const isMobile = useIsMobile()
  const subjectId = useId()
  const { canGoPrev, canGoNext, goPrev, goNext, returnToListUrl } =
    useMailDetailNavigation()

  const { data, isLoading, isError, error, refetch } = useGetMailQuery({
    folder,
    mailId: mail_id,
    accountId: account,
  })

  const { handlePrint, isPrintDisabled } = usePrintMail(data, {
    attachmentsUrl: buildAttachmentsUrl({
      accountId: account,
      folder,
      mailId: mail_id,
    }),
  })
  const { folderType } = useCurrentFolder(folder, account)
  const { rightActions, handleMailAction, hideReplyActions } =
    useMailReplyActions({
      mail: data,
      mailId: mail_id,
      folder,
      accountId: account,
      folderType,
    })
  const { folderSpecificActions, handleFolderSpecificAction } =
    useMailDetailFolderActions({
      folderType,
      folder,
      accountId: account,
      mailId: mail_id,
      mail: data,
    })
  useDocumentTitle(data?.subject, 1)

  useEffect(() => {
    if (mail_id) rememberOpenMail(mail_id)
  }, [mail_id])

  if (!mail_id) return null
  if (isLoading)
    return (
      <div className="flex h-full w-full">
        <MailDetailSkeleton />
      </div>
    )
  if (isError || !data)
    return (
      <div className="flex h-full w-full">
        <MailDetailError
          error={error}
          folderPath={folder}
          accountId={Array.isArray(account) ? account[0] : account}
          refetch={() => {
            void refetch()
          }}
        />
      </div>
    )

  const {
    from: fromRaw,
    to: toRaw,
    cc: ccRaw,
    isMailingList,
    date,
    subject,
  } = data
  const from = parseEmailContact(fromRaw)
  const to = toRaw.map(parseEmailContact)
  const cc = ccRaw ? ccRaw.map(parseEmailContact) : []

  // IMAP UIDs are not contiguous and the list can be sorted or filtered, so
  // prev / next follow the order of the displayed list (like the full-page
  // view) instead of computing UID ± 1.
  const handleNavigationAction = (_idx: number, action: Action) => {
    if (action.id === ActionId.GO_BACK) {
      goPrev()
    } else if (action.id === ActionId.GO_NEXT) {
      goNext()
    }
  }

  const actions = {
    navigation: [
      {
        id: ActionId.GO_BACK,
        icon: <ChevronLeft size={18} />,
        title: t('previous-mail.string'),
        disabled: !canGoPrev,
      },
      {
        id: ActionId.GO_NEXT,
        icon: <ChevronRight size={18} />,
        title: t('next-mail.string'),
        disabled: !canGoNext,
      },
    ],
  }

  return (
    <article
      aria-labelledby={subjectId}
      className="flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden"
    >
      <div className="flex min-h-0 w-full flex-1 flex-col">
        {/* One toolbar line with a single border; the message below has no
            frame, like the list next to it. */}
        <div className="flex min-h-12 shrink-0 items-center gap-2 border-b px-3 py-1">
          <MailReturnButton
            folderPath={folder}
            returnUrl={returnToListUrl}
            variant={isMobile ? 'back' : 'close'}
          />
          <MailDetailActionBar
            accountId={Array.isArray(account) ? account[0] : account}
            folder={folder}
            folderType={folderType}
            mailId={mail_id}
            mail={data}
            seen={data.seen}
            flagged={data.flagged}
            flags={data.flags}
            onPrint={handlePrint}
            isPrintDisabled={isPrintDisabled}
          />
          <div className="ml-auto">
            {isMobile ? (
              <MailActionsBar
                actions={[
                  ...folderSpecificActions,
                  ...(hideReplyActions ? [] : rightActions),
                ]}
                onAction={(idx, action) => {
                  if (handleFolderSpecificAction(action)) return
                  handleMailAction(idx, action)
                }}
              />
            ) : (
              <MailActionsBar
                actions={actions.navigation}
                onAction={(idx, action) => handleNavigationAction(idx, action)}
              />
            )}
          </div>
        </div>
        <MailSubject
          id={subjectId}
          subject={subject}
          className="h-auto min-h-fit shrink-0"
          labels={
            <MailSubjectLabels
              accountId={account}
              folder={folder}
              mailId={mail_id}
              flags={data.flags}
              listVisible
            />
          }
        />
        <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
          <div className="shrink-0 px-2 sm:px-6">
            {data.crypto && (
              <div className="mb-3">
                <MailCryptoBanner
                  crypto={data.crypto}
                  accountId={account}
                  folder={folder}
                  mailId={mail_id}
                />
              </div>
            )}
            {isMobile ? (
              <MailHeaderMobile
                from={from}
                to={to}
                cc={cc}
                showUnsubscribeButton={!!isMailingList}
                date={date}
              />
            ) : (
              <MailHeader
                from={from}
                to={to}
                cc={cc}
                showUnsubscribeButton={!!isMailingList}
                date={date}
                mail={data}
                mailId={mail_id}
                folder={folder}
                accountId={account}
              />
            )}
          </div>
          <div className="scrollbar-thin-gray min-h-0 flex-1 overflow-y-auto px-2 pb-6 sm:px-6">
            <MailContent
              body={data.body}
              attachments={data.attachments}
              attachmentsUrl={buildAttachmentsUrl({
                accountId: account,
                folder,
                mailId: mail_id,
              })}
            />
          </div>
        </div>
      </div>
    </article>
  )
}

export default VisualizationPage
