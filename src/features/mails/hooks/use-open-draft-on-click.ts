'use client'

import { useEditServerDraft } from '@/features/mails/hooks/use-edit-server-draft'
import type { ImapFolderType } from '@/features/mails/mails-types'
import { isDraftFolderType } from '@/features/mails/utils/folder-type-helpers'
import { useCallback } from 'react'

interface OpenDraftOptions {
  folderType?: ImapFolderType
  folderPath: string
  accountId: string
  mailId: string
}

export function useOpenDraftOnClick() {
  const editServerDraft = useEditServerDraft()

  /** True when the click was handled as a draft (no navigation to the message). */
  const openDraftIfNeeded = useCallback(
    async ({ folderType, folderPath, accountId, mailId }: OpenDraftOptions) => {
      if (!isDraftFolderType(folderType)) return false
      await editServerDraft({ accountId, folder: folderPath, mailId })
      return true
    },
    [editServerDraft]
  )

  return { openDraftIfNeeded, isDraftFolderType }
}
