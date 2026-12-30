'use client'

import { isFocusUnwanted } from '@/lib/a11y/focus'
import { getFocusOrigin } from '@/lib/a11y/focus-origin'
import { setRef } from '@/lib/set-ref'
import { useCallback, useRef, type ForwardedRef } from 'react'

/**
 * A menu goes away with its entries: the element to come back to is the button
 * that opened it (Radix names a menu after its trigger).
 */
export function outOfMenus(element: Element | null): Element | null {
  let current = element
  let menu = current?.closest('[role="menu"]')
  while (menu) {
    const trigger = document.getElementById(
      menu.getAttribute('aria-labelledby') ?? ''
    )
    if (!trigger) return current
    current = trigger
    menu = trigger.closest('[role="menu"]')
  }
  return current
}

/**
 * Gives the focus back to the element that opened a dialog. Radix only does it
 * for its own `Trigger`; a dialog opened from state (a row, a calendar event, a
 * menu entry) would leave the focus on the page body.
 *
 * Call `rememberFocus` when the dialog opens and `restoreFocus` when it closes,
 * and give `contentRef` to its content: a field with `autoFocus` has the focus
 * before the dialog opens for Radix, which then does not tell it.
 */
export function useRestoreFocus<T extends HTMLElement>(ref: ForwardedRef<T>) {
  const openerRef = useRef<Element | null>(null)
  const shownRef = useRef<T | null>(null)

  const contentRef = useCallback(
    (content: T | null) => {
      if (content && content !== shownRef.current) {
        shownRef.current = content
        if (content.contains(document.activeElement)) {
          openerRef.current = outOfMenus(getFocusOrigin(content))
        }
      }
      setRef(ref, content)
    },
    [ref]
  )

  const rememberFocus = useCallback(() => {
    openerRef.current = outOfMenus(document.activeElement)
  }, [])

  const restoreFocus = useCallback((event: Event) => {
    const opener = openerRef.current
    openerRef.current = null
    if (event.defaultPrevented) return
    // Something else took the focus while closing: leave it there.
    if (document.activeElement && document.activeElement !== document.body) {
      return
    }
    if (
      !(opener instanceof HTMLElement) ||
      opener === document.body ||
      !opener.isConnected
    ) {
      return
    }
    if (isFocusUnwanted(opener)) return
    event.preventDefault()
    opener.focus()
  }, [])

  return { contentRef, rememberFocus, restoreFocus }
}
