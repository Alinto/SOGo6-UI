'use client'

import { announce } from '@/lib/a11y/announcer'
import { useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'

interface MailListState {
  selectedCount: number
  /** What is listed: page, filter, order, search… */
  view: string
  /** The mails of this view are loaded. */
  isReady: boolean
  /** Messages in the whole view; undefined when unknown (offline). */
  count?: number
  page: number
  pages: number
}

/**
 * Tells screen reader users what changes away from their focus: how many
 * messages are selected, and what a new page, filter, order or search shows.
 */
export function useAnnounceMailList({
  selectedCount,
  view,
  isReady,
  count,
  page,
  pages,
}: MailListState) {
  const t = useTranslations('ANNOUNCEMENTS.mail')
  const announcedCount = useRef(0)
  // Null until the first list is shown: opening a folder is no change.
  const announcedView = useRef<string | null>(null)

  useEffect(() => {
    if (announcedCount.current === selectedCount) return
    announcedCount.current = selectedCount
    if (selectedCount > 0) {
      announce(t('selected.string', { count: selectedCount }))
    }
  }, [selectedCount, t])

  useEffect(() => {
    if (!isReady || count === undefined || announcedView.current === view) {
      return
    }
    const isFirst = announcedView.current === null
    announcedView.current = view
    if (isFirst) return
    announce(
      t('list_updated.string', { count, page, pages: Math.max(1, pages) })
    )
  }, [view, isReady, count, page, pages, t])
}
