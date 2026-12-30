'use client'

import { firstFocusableIn, focusIfLost } from '@/lib/a11y/focus'
import { getLastInput } from '@/lib/a11y/last-input'
import { useEffect } from 'react'

const HEADER_ID = 'calendar-more-events-day'

/**
 * Keyboard way in and out of the "+N more" list: react-big-calendar draws it
 * far from its button, unnamed, and leaves the focus where it was.
 */
export function useMoreEventsFocus() {
  useEffect(() => {
    let opener: HTMLElement | null = null
    let frame = 0
    let cancelRestore = () => {}

    // Captured: the library stops the click.
    const handleClick = (event: MouseEvent) => {
      const button =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>('.rbc-show-more')
          : null
      if (!button) return
      opener = button
      frame = requestAnimationFrame(() => {
        const list = document.querySelector<HTMLElement>('.rbc-overlay')
        if (!list) return
        const header = list.querySelector('.rbc-overlay-header')
        if (header) {
          header.id = HEADER_ID
          list.setAttribute('role', 'group')
          list.setAttribute('aria-labelledby', HEADER_ID)
        }
        if (getLastInput() === 'other') firstFocusableIn(list)?.focus()
      })
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !opener) return
      const list = document.querySelector('.rbc-overlay')
      if (!list?.contains(document.activeElement)) return
      const button = opener
      cancelRestore = focusIfLost(() => (button.isConnected ? button : null))
    }

    document.addEventListener('click', handleClick, true)
    document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      cancelAnimationFrame(frame)
      cancelRestore()
      document.removeEventListener('click', handleClick, true)
      document.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [])
}
