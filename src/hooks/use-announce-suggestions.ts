'use client'

import { announce } from '@/lib/a11y/announcer'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef } from 'react'

interface Suggestions {
  /** Text the suggestions are for; empty when nothing is searched. */
  query: string
  count: number
  /** False while they load or when their list is closed. */
  isReady: boolean
}

/**
 * Reads out how many suggestions a field shows, once for each text typed:
 * the list opens away from the focus, and nothing tells when it is empty.
 * Returns a function that reads out what was added.
 */
export function useAnnounceSuggestions({ query, count, isReady }: Suggestions) {
  const t = useTranslations('ANNOUNCEMENTS')
  const announcedFor = useRef('')

  useEffect(() => {
    if (!query) announcedFor.current = ''
    if (!query || !isReady || announcedFor.current === query) return
    announcedFor.current = query
    announce(t('suggestions.string', { count }))
  }, [query, count, isReady, t])

  return useCallback(
    (name: string) => announce(t('added_named.string', { name })),
    [t]
  )
}
