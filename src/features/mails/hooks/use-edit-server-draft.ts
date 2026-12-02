'use client'

import type { ImapMessages } from '@/features/mails/mails-types'
import {
  selectAllDrafts,
  selectOpenDraftIds,
} from '@/features/mails/store/mail-compose-selectors'
import {
  createDraft,
  setActiveDraft,
  type MailComposeDraft,
} from '@/features/mails/store/mail-compose-slice'
import { useLazyGetEditMessageQuery } from '@/features/mails/store/mails-api'
import { apiDataToMailComposeDraft } from '@/features/mails/utils/mail-compose-from-api'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { createClientId } from '@/lib/utils/create-client-id'
import { useTranslations } from 'next-intl'
import { useCallback } from 'react'
import { toast } from 'sonner'

export interface EditServerDraftOptions {
  accountId: string
  folder: string
  mailId: string
  /** Already loaded message, completed by the /edit response. */
  mail?: ImapMessages
}

/**
 * Drafts being opened with /edit, shared by every caller (list row, detail
 * action). /edit copies the draft and deletes the original, so a second
 * request for the same message fails or opens a second copy.
 */
const pendingEdits = new Set<string>()

const pendingEditKey = ({
  accountId,
  folder,
  mailId,
}: EditServerDraftOptions) => JSON.stringify([accountId, folder, mailId])

/** Open compose window already editing this message of the Drafts folder. */
export function findOpenDraftForMail(
  openDraftIds: string[],
  drafts: Record<string, MailComposeDraft | undefined>,
  accountId: string,
  mailId: string
): string | undefined {
  return openDraftIds.find((draftId) => {
    const source = drafts[draftId]?.sourceMail
    return source?.accountId === accountId && source.uids.includes(mailId)
  })
}

/**
 * Open a message of a Drafts folder in a compose window: bring back the
 * window already editing it, otherwise call /edit once and open the copy it
 * returns. A failed /edit shows an error and opens nothing.
 */
export function useEditServerDraft() {
  const t = useTranslations('MAILS_COMMONS')
  const dispatch = useAppDispatch()
  const openDraftIds = useAppSelector(selectOpenDraftIds)
  const allDrafts = useAppSelector(selectAllDrafts)
  const [triggerGetEditMessage] = useLazyGetEditMessageQuery()

  return useCallback(
    async (options: EditServerDraftOptions): Promise<void> => {
      const { accountId, folder, mailId, mail } = options

      const existingDraftId = findOpenDraftForMail(
        openDraftIds,
        allDrafts,
        accountId,
        mailId
      )
      if (existingDraftId) {
        dispatch(setActiveDraft(existingDraftId))
        return
      }

      const lockKey = pendingEditKey(options)
      if (pendingEdits.has(lockKey)) return
      pendingEdits.add(lockKey)

      try {
        const result = await triggerGetEditMessage({
          folder,
          mailId,
          accountId,
        })
        if (result.error || !result.data) {
          toast.error(t('mail_display.draft_open_error.string'))
          return
        }

        const copyUid = result.data.uid ? String(result.data.uid) : null
        const draftId = createClientId()
        dispatch(
          createDraft({
            draftId,
            initialData: {
              ...apiDataToMailComposeDraft(draftId, {
                ...mail,
                ...result.data,
              }),
              sourceMail: {
                accountId,
                uids:
                  copyUid && copyUid !== mailId ? [mailId, copyUid] : [mailId],
              },
            },
          })
        )
      } finally {
        pendingEdits.delete(lockKey)
      }
    },
    [allDrafts, dispatch, openDraftIds, t, triggerGetEditMessage]
  )
}
