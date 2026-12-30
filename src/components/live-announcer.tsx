'use client'

import {
  subscribeToAnnouncements,
  type AnnouncementPriority,
} from '@/lib/a11y/announcer'
import { memo, useEffect, useState } from 'react'

/** Messages sent together are read together. */
const GROUP_MS = 150
/** Long enough to be read, then removed so nobody finds a stale text. */
const CLEAR_MS = 7000

const EMPTY = { polite: '', assertive: '' }

/**
 * The live regions that read out `announce()` messages. They stay mounted:
 * a region added together with its text is often not read.
 */
function LiveAnnouncer() {
  const [messages, setMessages] = useState(EMPTY)

  useEffect(() => {
    const pending: Record<AnnouncementPriority, string[]> = {
      polite: [],
      assertive: [],
    }
    let showTimer: ReturnType<typeof setTimeout> | undefined
    let clearTimer: ReturnType<typeof setTimeout> | undefined

    const unsubscribe = subscribeToAnnouncements((message, priority) => {
      if (!pending[priority].includes(message)) pending[priority].push(message)
      // Emptied first, so that the same message twice is read twice.
      setMessages(EMPTY)
      clearTimeout(showTimer)
      clearTimeout(clearTimer)
      showTimer = setTimeout(() => {
        setMessages({
          polite: pending.polite.join('. '),
          assertive: pending.assertive.join('. '),
        })
        pending.polite = []
        pending.assertive = []
        clearTimer = setTimeout(() => setMessages(EMPTY), CLEAR_MS)
      }, GROUP_MS)
    })

    return () => {
      unsubscribe()
      clearTimeout(showTimer)
      clearTimeout(clearTimer)
    }
  }, [])

  return (
    <div className="sr-only">
      <div aria-live="polite" aria-atomic="true" data-testid="announcer-polite">
        {messages.polite}
      </div>
      <div
        aria-live="assertive"
        aria-atomic="true"
        data-testid="announcer-assertive"
      >
        {messages.assertive}
      </div>
    </div>
  )
}

export default memo(LiveAnnouncer)
