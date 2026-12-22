'use client'

import { useCurrentFolder } from '@/features/mails/hooks/use-current-folder'
import type { ImapMessagesList } from '@/features/mails/mails-types'
import { announce } from '@/lib/a11y/announcer'
import { useMailReceivedListener } from '@/lib/redux/sse/hooks/use-mail-received-listener'
import { useTranslations } from 'next-intl'
import { useCallback, useMemo } from 'react'

export default function MailSSEListener() {
  const { folderPath } = useCurrentFolder()
  const t = useTranslations('MAILS_COMMONS')

  const fallbacks = useMemo(
    () => ({
      defaultSubject: t('sse.defaultSubject.string'),
      defaultSenderName: t('sse.defaultSender.string'),
    }),
    [t]
  )

  const tAnnounce = useTranslations('ANNOUNCEMENTS.mail')
  const announceMail = useCallback(
    (mail: ImapMessagesList) =>
      announce(
        tAnnounce('received.string', {
          sender: mail.from.name || mail.from.email,
          subject: mail.subject,
        })
      ),
    [tAnnounce]
  )

  useMailReceivedListener(folderPath, undefined, fallbacks, announceMail)

  return null
}
