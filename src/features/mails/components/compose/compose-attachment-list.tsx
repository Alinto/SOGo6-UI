'use client'

import { useFormatSize } from '@/features/mails/hooks/use-format-size'
import { useAnnounceRemoved } from '@/hooks/use-announce-removed'
import { useListFocus } from '@/hooks/use-list-focus'
import { useAppDispatch } from '@/lib/redux/hooks'
import { cn } from '@/lib/utils'
import { Download, Paperclip, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { RefObject } from 'react'
import {
  useDeleteAttachmentMutation,
  useLazyDownloadAttachmentQuery,
} from '../../store/mail-api'
import type { MailComposeAttachment } from '../../store/mail-compose-slice'
import { removeAttachment } from '../../store/mail-compose-slice'

interface ComposeAttachmentListProps {
  draftId: string
  accountId: string
  mailKey: string | null
  attachments: MailComposeAttachment[]
  /** Focused once the last attachment is removed. */
  fallbackRef?: RefObject<HTMLElement | null>
}

export function ComposeAttachmentList({
  draftId,
  accountId,
  mailKey,
  attachments,
  fallbackRef,
}: ComposeAttachmentListProps) {
  const t = useTranslations('COMPOSE')
  const dispatch = useAppDispatch()
  const [deleteAttachment] = useDeleteAttachmentMutation()
  const [triggerDownloadAttachment] = useLazyDownloadAttachmentQuery()
  const formatSize = useFormatSize()
  const announceRemoved = useAnnounceRemoved()
  const listRef = useListFocus<HTMLDivElement>({ fallbackRef })

  if (attachments.length === 0) return null

  const removeFromDraft = (attachment: MailComposeAttachment) => {
    announceRemoved(attachment.name)
    dispatch(removeAttachment({ draftId, attachmentId: attachment.draftId }))
  }

  const handleDeleteAttachment = async (attachment: MailComposeAttachment) => {
    // Not on the server draft yet: local removal is enough. A completed
    // upload may still keep its File (PWA outbox mode) but it is on the
    // server draft, so it must be deleted there or it would still be sent.
    if (attachment.uploadStatus !== 'completed' || mailKey == null) {
      removeFromDraft(attachment)
      return
    }
    const result = await deleteAttachment({
      accountId,
      mailKey,
      filename: attachment.name,
    })

    if (!('error' in result)) {
      removeFromDraft(attachment)
    }
  }

  const handleDownloadAttachment = async (
    attachment: MailComposeAttachment
  ) => {
    if (attachment.file instanceof File) {
      const url = URL.createObjectURL(attachment.file)
      const link = document.createElement('a')
      link.href = url
      link.download = attachment.name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      return
    }
    if (attachment.uploadStatus !== 'completed' || mailKey == null) return

    try {
      const blob = await triggerDownloadAttachment({
        accountId,
        mailKey,
        filename: attachment.name,
      }).unwrap()

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = attachment.name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Failed to download attachment:', error)
    }
  }

  return (
    <div
      ref={listRef}
      role="list"
      aria-label={t('attachment.list.string', { count: attachments.length })}
      className="flex flex-col gap-1 border-t px-4 py-2"
    >
      {attachments.map((att) => {
        const progressLabel = `${att.uploadProgress ?? 0}%`
        return (
          <div
            key={att.draftId}
            role="listitem"
            data-focus-item={att.draftId}
            className={cn(
              'bg-muted flex flex-col rounded px-2 py-1.5 text-xs',
              att.uploadStatus === 'error' && 'border-destructive border'
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Paperclip
                  aria-hidden
                  className={cn(
                    'h-3 w-3 shrink-0',
                    att.uploadStatus === 'uploading' && 'animate-pulse'
                  )}
                />
                <span className="truncate">{att.name}</span>
                <span className="text-muted-foreground shrink-0">
                  {formatSize(att.size)}
                </span>
                {att.uploadStatus === 'error' && (
                  <span className="text-destructive shrink-0">
                    {t('attachment_error.string')}
                  </span>
                )}
              </div>
              <div className="flex gap-1">
                {(att.uploadStatus === 'completed' ||
                  att.file instanceof File) && (
                  <button
                    type="button"
                    className="hover:text-primary ml-2 shrink-0 cursor-pointer"
                    onClick={() => void handleDownloadAttachment(att)}
                    title={t('attachment.download.string')}
                    aria-label={t('attachment.download_named.string', {
                      name: att.name,
                    })}
                  >
                    <Download className="h-3 w-3" aria-hidden />
                  </button>
                )}
                <button
                  type="button"
                  className="hover:text-destructive shrink-0 cursor-pointer"
                  onClick={() => void handleDeleteAttachment(att)}
                  disabled={att.uploadStatus === 'uploading'}
                  aria-label={t('attachment.remove_named.string', {
                    name: att.name,
                  })}
                >
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </div>
            </div>

            {att.uploadStatus === 'uploading' && (
              <div className="mt-1.5 flex items-center gap-2">
                <div className="bg-muted-foreground/20 h-1 flex-1 overflow-hidden rounded-full">
                  <div
                    className="bg-primary h-full rounded-full transition-all duration-300"
                    style={{ width: progressLabel }}
                  />
                </div>
                <span className="text-muted-foreground w-7 shrink-0 text-right">
                  {progressLabel}
                </span>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default ComposeAttachmentList
