'use client'

import { announce } from '@/lib/a11y/announcer'
import { useTranslations } from 'next-intl'
import { useCallback } from 'react'

/** Reads out "{name} removed", or "Item removed" without a name. */
export function useAnnounceRemoved() {
  const t = useTranslations('ANNOUNCEMENTS')

  return useCallback(
    (name?: string | null) => {
      const label = name?.trim()
      announce(
        label ? t('removed_named.string', { name: label }) : t('removed.string')
      )
    },
    [t]
  )
}
