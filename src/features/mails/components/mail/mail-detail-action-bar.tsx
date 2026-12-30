'use client'

import { useCurrentFolder } from '@/features/mails/hooks/use-current-folder'
import { useMailDetailFolderActions } from '@/features/mails/hooks/use-mail-detail-folder-actions'
import { useMailItemActions } from '@/features/mails/hooks/use-mail-item-actions'
import type { ImapFolderType } from '@/features/mails/mails-types'
import {
  useDownloadMailMutation,
  useLazyGetMailRawQuery,
} from '@/features/mails/store/mails-api'
import { escapeHtml } from '@/features/mails/utils/escape-html'
import { getMailPermissions } from '@/features/mails/utils/folder-permissions'
import { useCreateTaskFromMail } from '@/features/tasks/hooks/use-create-task-from-mail'
import { announce } from '@/lib/a11y/announcer'
import { useRouter } from '@/lib/i18n/navigation'
import { Inbox, Mail, ShieldX, Star, Tag, Trash2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useCallback, useState } from 'react'
import MailActionsBar from './mail-action-bar'
import {
  MailActionConfirmDialog,
  type MailActionConfirmVariant,
} from './mail-action-confirm-dialog'
import MailLabelPickerDialog from './mail-label-picker-dialog'
import MailMoreActionsMenu from './mail-more-actions-menu'
import MailMoveCopyMenu, {
  type MailMoveCopyMenuMode,
} from './mail-move-copy-menu'
import MailMoveDialog from './mail-move-dialog'
import { ActionId, type Action } from './types'

export type MailDetailActionBarProps = {
  accountId: string
  folder: string
  folderType?: ImapFolderType
  mailId: string
  mail?: import('@/features/mails/mails-types').ImapMessages
  seen: boolean
  flagged?: boolean
  flags?: string[]
  enableLabel?: boolean
  enableDesktopMore?: boolean
  onPrint?: () => void
  isPrintDisabled?: boolean
}

export default function MailDetailActionBar({
  accountId,
  folder,
  folderType: folderTypeProp,
  mailId,
  mail,
  seen,
  flagged = false,
  flags = [],
  enableLabel = true,
  enableDesktopMore = true,
  onPrint,
  isPrintDisabled = false,
}: MailDetailActionBarProps) {
  const t = useTranslations('MAILS_COMMONS.mail_display.action-bar')
  const locale = useLocale()
  const tAnnounce = useTranslations('ANNOUNCEMENTS.mail')
  const { push } = useRouter()
  const { folderType: resolvedFolderType, folder: folderNode } =
    useCurrentFolder(folder, accountId)
  const folderType = folderTypeProp ?? resolvedFolderType
  // Rights sent with the opened mail win over the ones of the folder tree;
  // none while neither is known (tree still loading).
  const permissions = getMailPermissions(mail?.rights, folderNode)
  const { folderSpecificActions, handleFolderSpecificAction } =
    useMailDetailFolderActions({
      folderType,
      folder,
      accountId,
      mailId,
      mail,
    })
  const [confirmVariant, setConfirmVariant] =
    useState<MailActionConfirmVariant | null>(null)
  const [labelOpen, setLabelOpen] = useState(false)
  const [createFolderMode, setCreateFolderMode] =
    useState<MailMoveCopyMenuMode | null>(null)

  const handleRemoved = useCallback(() => {
    push(`/u/${accountId}/${encodeURIComponent(folder)}`)
  }, [accountId, folder, push])

  const {
    deleteMail,
    markUnread,
    markSpam,
    markHam,
    reportPhishing,
    reportIllegal,
    moveMail,
    copyMail,
    applyLabel,
    removeLabel,
    markImportant,
    removeImportant,
    isJunk,
    isLoading,
  } = useMailItemActions({
    accountId,
    folder,
    mailId,
    seen,
    onRemoved: handleRemoved,
  })

  const createTaskFromMail = useCreateTaskFromMail()
  const [downloadMail] = useDownloadMailMutation()
  const [fetchRaw] = useLazyGetMailRawQuery()

  const openConfirm = useCallback((variant: MailActionConfirmVariant) => {
    setConfirmVariant(variant)
  }, [])

  const handleConfirm = useCallback(() => {
    if (!confirmVariant) return
    const run = async () => {
      try {
        if (confirmVariant === 'delete') {
          if (await deleteMail()) announce(tAnnounce('deleted.string'))
        } else if (confirmVariant === 'spam') await markSpam()
        else if (confirmVariant === 'ham') await markHam()
        setConfirmVariant(null)
      } catch {
        // notifications handle errors
      }
    }
    void run()
  }, [confirmVariant, deleteMail, markSpam, markHam, tAnnounce])

  const handleDownload = useCallback(async () => {
    try {
      const blob = await downloadMail({
        accountId,
        folder,
        mailId,
        format: 'eml',
      }).unwrap()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `mail-${mailId}.eml`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      // notification from mutation if added later
    }
  }, [downloadMail, accountId, folder, mailId])

  const handleViewSource = useCallback(async () => {
    try {
      const raw = await fetchRaw({ accountId, folder, mailId }).unwrap()
      const w = window.open('', '_blank')
      if (w) {
        const title = [t('view_source.string'), mail?.subject]
          .filter(Boolean)
          .join(' - ')
        w.document.write(
          `<html lang="${locale}"><head><title>${escapeHtml(title)}</title></head><body><pre>${raw.replace(/</g, '&lt;')}</pre></body></html>`
        )
        w.document.close()
      }
    } catch {
      // silent
    }
  }, [fetchRaw, accountId, folder, mailId, mail, t, locale])

  const handleMainAction = useCallback(
    (_idx: number, action: Action) => {
      if (action.disabled || isLoading) return
      if (handleFolderSpecificAction(action)) return
      switch (action.id) {
        case ActionId.DELETE:
          openConfirm('delete')
          break
        case ActionId.SPAM:
          openConfirm('spam')
          break
        case ActionId.HAM:
          openConfirm('ham')
          break
        case ActionId.MARK_UNREAD:
          void markUnread()
          break
        case ActionId.LABEL:
          if (enableLabel) setLabelOpen(true)
          break
        case ActionId.IMPORTANT:
          void (flagged ? removeImportant() : markImportant())
          break
        default:
          break
      }
    },
    [
      isLoading,
      openConfirm,
      markUnread,
      enableLabel,
      flagged,
      markImportant,
      removeImportant,
      handleFolderSpecificAction,
    ]
  )

  const handleSelectMoveCopyDestination = useCallback(
    (mode: MailMoveCopyMenuMode, destination: string) => {
      void (mode === 'copy' ? copyMail(destination) : moveMail(destination))
    },
    [moveMail, copyMail]
  )

  const spamOrHamAction: Action = isJunk
    ? {
        id: ActionId.HAM,
        icon: <Inbox size={18} />,
        title: t('report_not_spam.string'),
        disabled: isLoading || !permissions.canMoveOut,
      }
    : {
        id: ActionId.SPAM,
        icon: <ShieldX size={18} />,
        title: t('report_spam.string'),
        disabled: isLoading || !permissions.canMoveOut,
      }

  const desktopActions: Action[] = [
    ...folderSpecificActions,
    {
      id: ActionId.IMPORTANT,
      icon: (
        <Star
          size={18}
          className={flagged ? 'fill-star text-star-stroke' : undefined}
        />
      ),
      title: flagged
        ? t('unmark_important.string')
        : t('mark_important.string'),
      disabled: isLoading || !permissions.canWriteFlags,
    },
    {
      id: ActionId.MARK_UNREAD,
      icon: <Mail size={18} />,
      title: t('mark_unread.string'),
      disabled: isLoading || seen === false || !permissions.canMarkRead,
    },
    {
      id: ActionId.DELETE,
      icon: <Trash2 size={18} />,
      title: t('delete.string'),
      disabled: isLoading || !permissions.canDelete,
    },
    spamOrHamAction,

    {
      id: ActionId.LABEL,
      icon: <Tag size={18} />,
      title: t('label.string'),
      disabled: isLoading || !enableLabel || !permissions.canWriteFlags,
    },
  ]

  const mobileMoreMenu = (
    <MailMoreActionsMenu
      disabled={isLoading}
      isJunk={isJunk}
      markUnreadDisabled={seen === false || !permissions.canMarkRead}
      labelDisabled={!enableLabel || !permissions.canWriteFlags}
      moveDisabled={!permissions.canMoveOut}
      copyDisabled={!permissions.canCopyOut}
      showDownload
      showSpamActions
      showLabel
      showMoveCopy
      showPrint={false}
      showViewSource
      folderSpecificActions={folderSpecificActions}
      accountId={accountId}
      currentFolder={folder}
      onMarkUnread={() => void markUnread()}
      onLabel={() => setLabelOpen(true)}
      onMarkSpam={() => openConfirm('spam')}
      onMarkHam={() => openConfirm('ham')}
      onFolderSpecificAction={handleFolderSpecificAction}
      onPhishing={() => void reportPhishing()}
      onIllegal={() => void reportIllegal()}
      onDownload={() => void handleDownload()}
      onViewSource={() => void handleViewSource()}
      onCreateTask={() => createTaskFromMail(mail)}
      onSelectDestination={handleSelectMoveCopyDestination}
      onCreateFolder={setCreateFolderMode}
    />
  )

  const desktopMoreMenu = enableDesktopMore ? (
    <MailMoreActionsMenu
      disabled={isLoading}
      moveDisabled={!permissions.canMoveOut}
      showDownload
      showPrint
      showViewSource
      onPhishing={() => void reportPhishing()}
      onIllegal={() => void reportIllegal()}
      onDownload={() => void handleDownload()}
      onPrint={onPrint}
      printDisabled={isPrintDisabled}
      onViewSource={() => void handleViewSource()}
      onCreateTask={() => createTaskFromMail(mail)}
      triggerClassName="rounded-r-md"
    />
  ) : null

  return (
    <>
      <div className="flex gap-2 sm:hidden">
        <MailActionsBar
          actions={[
            {
              id: ActionId.MARK_UNREAD,
              icon: <Mail size={18} />,
              title: t('mark_unread.string'),
              disabled: isLoading || seen === false || !permissions.canMarkRead,
            },
            {
              id: ActionId.DELETE,
              icon: <Trash2 size={18} />,
              title: t('delete.string'),
              disabled: isLoading || !permissions.canDelete,
            },
          ]}
          onAction={(_idx, action) => {
            if (action.id === ActionId.DELETE) openConfirm('delete')
            else if (action.id === ActionId.MARK_UNREAD) void markUnread()
          }}
        />
        {mobileMoreMenu}
      </div>
      <div className="hidden items-center sm:inline-flex">
        <MailActionsBar actions={desktopActions} onAction={handleMainAction}>
          <MailMoveCopyMenu
            accountId={accountId}
            currentFolder={folder}
            disabled={isLoading}
            moveDisabled={!permissions.canMoveOut}
            copyDisabled={!permissions.canCopyOut}
            onSelectDestination={handleSelectMoveCopyDestination}
            onCreateFolder={setCreateFolderMode}
            triggerClassName={desktopMoreMenu ? undefined : 'rounded-r-md'}
          />
          {desktopMoreMenu}
        </MailActionsBar>
      </div>

      <MailActionConfirmDialog
        open={confirmVariant != null}
        onOpenChange={(open) => {
          if (!open) setConfirmVariant(null)
        }}
        variant={confirmVariant ?? 'delete'}
        isLoading={isLoading}
        onConfirm={handleConfirm}
      />

      {enableLabel ? (
        <MailLabelPickerDialog
          open={labelOpen}
          onOpenChange={setLabelOpen}
          appliedFlags={flags}
          onApplyLabel={applyLabel}
          onRemoveLabel={removeLabel}
          isLoading={isLoading}
        />
      ) : null}

      <MailMoveDialog
        open={createFolderMode != null}
        onOpenChange={(open) => {
          if (!open) setCreateFolderMode(null)
        }}
        accountId={accountId}
        currentFolder={folder}
        isLoading={isLoading}
        mode={createFolderMode ?? 'move'}
        onConfirm={async (destination) => {
          await (createFolderMode === 'copy'
            ? copyMail(destination)
            : moveMail(destination))
          setCreateFolderMode(null)
        }}
      />
    </>
  )
}
