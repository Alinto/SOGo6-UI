'use client'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useCreateUserMailboxMutation } from '@/features/user-settings/mail/external-accounts/store/mailboxes-api'
import type { MailboxPOST } from '@/features/user-settings/mail/external-accounts/store/mailboxes-api-types'
import { useTranslations } from 'next-intl'
import { useCallback } from 'react'
import { MODE_CREATE } from '../external-accounts-utils'
import ExternalAccountForm from './external-accounts-edit-form'

interface AddExternalAccountDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AddExternalAccountDialog({
  open,
  onOpenChange,
}: AddExternalAccountDialogProps) {
  const t = useTranslations('US_MAIL_EXTERNAL_ACCOUNTS')
  const [create] = useCreateUserMailboxMutation()
  const save = useCallback(
    (mailbox: MailboxPOST) => create(mailbox).unwrap(),
    [create]
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('new.title.string')}</DialogTitle>
        </DialogHeader>
        <ExternalAccountForm
          embedded
          mode={MODE_CREATE}
          manageData={save}
          onBack={() => onOpenChange(false)}
          onSuccess={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
