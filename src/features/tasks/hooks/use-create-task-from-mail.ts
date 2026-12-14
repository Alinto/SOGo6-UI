'use client'

import { useAppDispatch } from '@/lib/redux/hooks'
import { useTranslations } from 'next-intl'
import { useCallback } from 'react'
import { openCreateForm } from '../store/tasks-ui-slice'

export interface MailTaskSource {
  subject?: string | null
  from?: { name?: string | null; email?: string | null } | null
}

/** Open the task form prefilled from an email (title = subject). */
export function useCreateTaskFromMail() {
  const t = useTranslations('TASKS')
  const dispatch = useAppDispatch()

  return useCallback(
    (mail: MailTaskSource | null | undefined) => {
      const subject = mail?.subject?.trim() ?? ''
      const sender = mail?.from?.name || mail?.from?.email || ''
      const reference = t('from_mail.string', { subject })
      dispatch(
        openCreateForm({
          title: subject,
          description: sender ? `${reference}\n${sender}` : reference,
        })
      )
    },
    [dispatch, t]
  )
}
