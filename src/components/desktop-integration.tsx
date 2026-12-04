'use client'

import { useNewMailNotificationsEnabled } from '@/features/mails/hooks/use-new-mail-notifications-enabled'
import { createDraft } from '@/features/mails/store/mail-compose-slice'
import { useGetFoldersQuery } from '@/features/mails/store/mails-api'
import { isInboxFolderType } from '@/features/mails/utils/folder-type-helpers'
import { parseMailto } from '@/features/offline/share/parse-mailto'
import { plainTextToHtml } from '@/features/offline/share/plain-text-to-html'
import { getDesktopBridge } from '@/lib/desktop/desktop-bridge'
import { useAppDispatch } from '@/lib/redux/hooks'
import { getSSEServiceInstance } from '@/lib/redux/sse/sse-api'
import { SSEConnectionState } from '@/lib/redux/sse/types'
import { createClientId } from '@/lib/utils/create-client-id'
import { memo, useEffect, useRef, useState } from 'react'

/**
 * The web UI reloads folders only on user actions (and SSE events). The
 * desktop client lives in the tray for hours: reload them on a timer so the
 * badge and the count-based notification follow new mail.
 */
export const UNREAD_POLL_MS = 60_000

/**
 * With a live SSE stream, NewMailNotifications shows one notification per
 * message (with its sender and subject): the count-based one would double it.
 */
function hasLiveSSEStream(): boolean {
  return getSSEServiceInstance()?.getState() === SSEConnectionState.CONNECTED
}

/**
 * Glue with the desktop client (Electron shell in `desktop/`): keeps the
 * unread badge in sync, asks for a system notification when the unread
 * count grows and there is no SSE stream, and opens the compose window for
 * `mailto:` links from the OS. Renders nothing and does nothing in a
 * regular browser.
 */
function DesktopIntegration() {
  // Read after mount: the bridge only exists in the browser.
  const [bridge] = useState(getDesktopBridge)
  const dispatch = useAppDispatch()
  const notificationsEnabled = useNewMailNotificationsEnabled(!bridge)

  const { inboxUnseen } = useGetFoldersQuery(
    { accountId: '0' },
    {
      skip: !bridge,
      pollingInterval: UNREAD_POLL_MS,
      selectFromResult: ({ data }) => {
        const inbox = data?.find(
          (folder) => isInboxFolderType(folder.type) || folder.path === 'INBOX'
        )
        return { inboxUnseen: inbox?.unseen_count }
      },
    }
  )

  const previousUnseen = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!bridge || inboxUnseen === undefined) return
    bridge.setUnreadCount(inboxUnseen)
    const previous = previousUnseen.current
    // The first known count is a baseline, not new mail.
    if (
      previous !== undefined &&
      inboxUnseen > previous &&
      notificationsEnabled &&
      !hasLiveSSEStream()
    ) {
      bridge.notifyNewMail(inboxUnseen - previous)
    }
    previousUnseen.current = inboxUnseen
  }, [bridge, inboxUnseen, notificationsEnabled])

  // Clear the badge when leaving the logged-in area (logout).
  useEffect(() => {
    if (!bridge) return
    return () => bridge.setUnreadCount(0)
  }, [bridge])

  // The draft is created directly, not through the `?mailto=` deep link:
  // right after login, the switch to the user's language replaces the URL
  // and would drop it. A draft survives that navigation.
  useEffect(() => {
    if (!bridge) return
    return bridge.onOpenMailto((mailto) => {
      const { to, subject, body } = parseMailto(mailto)
      dispatch(
        createDraft({
          draftId: createClientId(),
          initialData: { to, subject, body: plainTextToHtml(body) },
        })
      )
    })
  }, [bridge, dispatch])

  return null
}

export default memo(DesktopIntegration)
