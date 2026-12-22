'use client'

import { useEffect, useState } from 'react'

/** Also keeps quick loads silent, like the skeletons that show late. */
const LIVE_TEXT_DELAY_MS = 300

/**
 * Text for a live region that appears together with it: empty at first, since
 * screen readers often only read what changes in a region already there.
 */
export function useLiveText(text: string): string {
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsReady(true), LIVE_TEXT_DELAY_MS)
    return () => clearTimeout(timer)
  }, [])

  return isReady ? text : ''
}
