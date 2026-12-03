'use client'

import { useNewMailNotificationPreferences } from '@/features/mails/hooks/use-new-mail-notification-preferences'
import { useNewMailNotificationsEnabled } from '@/features/mails/hooks/use-new-mail-notifications-enabled'
import { buildNewMailNotification } from '@/features/mails/utils/new-mail-notification'
import { getDesktopBridge } from '@/lib/desktop/desktop-bridge'
import { useRouter } from '@/lib/i18n/navigation'
import { useSSESubscription } from '@/lib/redux/sse/hooks/use-sse-subscription'
import type { SSEMessage } from '@/lib/redux/sse/types'
import { useTranslations } from 'next-intl'
import { memo, useCallback } from 'react'

const ICON = '/icons/icon-192.png'

function canNotify(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  )
}

/** Only when the user is not looking at SOGo. */
function isInBackground(): boolean {
  return document.visibilityState === 'hidden' || !document.hasFocus()
}

/**
 * System notification for each `mail:received` SSE event (sender, subject
 * and preview, or nothing when the user hides the content), when the user
 * enabled notifications. Uses the web Notification API: the browser and the
 * desktop client (Electron turns it into a native notification) behave the
 * same.
 */
function NewMailNotifications() {
  const enabled = useNewMailNotificationsEnabled()
  const preferences = useNewMailNotificationPreferences()
  const t = useTranslations('MAILS_COMMONS')
  const { push } = useRouter()

  const onMailReceived = useCallback(
    (message: SSEMessage) => {
      if (!canNotify() || !isInBackground()) return
      const content = buildNewMailNotification(
        message.data,
        { hideContent: preferences.hideContent },
        {
          defaultSender: t('sse.defaultSender.string'),
          defaultSubject: t('sse.defaultSubject.string'),
          hiddenTitle: t('sse.notification.hiddenTitle.string'),
          hiddenBody: t('sse.notification.hiddenBody.string'),
        }
      )
      const notification = new Notification(content.title, {
        body: content.body,
        tag: content.tag,
        icon: ICON,
      })
      notification.onclick = () => {
        notification.close()
        window.focus()
        // The desktop window may be hidden in the tray.
        getDesktopBridge()?.focusWindow?.()
        push(
          content.mailId
            ? `/u/0/INBOX/${encodeURIComponent(content.mailId)}`
            : '/u/0/INBOX'
        )
      }
    },
    [preferences.hideContent, push, t]
  )

  useSSESubscription('mail:received', onMailReceived, enabled)

  return null
}

export default memo(NewMailNotifications)
