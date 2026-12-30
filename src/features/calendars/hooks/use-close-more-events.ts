'use client'

import { useEffect } from 'react'

/**
 * Closes the "+N more" list with Escape. react-big-calendar only closes it on
 * a press outside, so one is reported from the document itself.
 */
export function useCloseMoreEventsOnEscape() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (!document.querySelector('.rbc-overlay')) return
      // An event card opened from the list closes first.
      if (
        document.querySelector(
          '[role="dialog"]:not([aria-modal="false"]), [role="alertdialog"]'
        )
      ) {
        return
      }
      document.dispatchEvent(new MouseEvent('mousedown'))
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
}
