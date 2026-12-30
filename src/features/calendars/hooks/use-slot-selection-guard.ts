'use client'

import { hasOpenOverlay } from '@/features/calendars/utils/open-overlay'
import { useCallback, useEffect, useRef } from 'react'

/**
 * Tells whether a slot selection reported by react-big-calendar comes from a
 * real press on the grid. It must be ignored when:
 * - the last input was a key: after a click, the library keeps a keydown
 *   listener that replays the old click on the next key press, so closing an
 *   event with Escape opened the creation form;
 * - the press only closed something open above the grid (event card, menu).
 */
export function useSlotSelectionGuard() {
  const allowedRef = useRef(true)

  useEffect(() => {
    const handlePress = () => {
      allowedRef.current = !hasOpenOverlay()
    }
    const handleKey = () => {
      allowedRef.current = false
    }
    // Capture on window: runs before the library and before Radix closes.
    window.addEventListener('pointerdown', handlePress, true)
    window.addEventListener('keydown', handleKey, true)
    return () => {
      window.removeEventListener('pointerdown', handlePress, true)
      window.removeEventListener('keydown', handleKey, true)
    }
  }, [])

  return useCallback(() => allowedRef.current, [])
}
