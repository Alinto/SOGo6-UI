'use client'

import { outOfMenus } from '@/hooks/use-restore-focus'
import { focusIfLost } from '@/lib/a11y/focus'
import { getLastInput } from '@/lib/a11y/last-input'
import { useCallback, useEffect, useRef } from 'react'

/** Lets the menu that opened the window give its focus back first. */
const SETTLE_MS = 50

const EDITOR = '[contenteditable="true"], textarea'

/** Drafts reopened by the app when it starts: they must not take the focus. */
const restoredDrafts = new Set<string>()

export function markDraftRestored(draftId: string) {
  restoredDrafts.add(draftId)
}

/** First thing left to fill in: recipients, subject, else the text. */
function focusFirstEmptyField(
  root: HTMLElement,
  hasRecipient: boolean,
  hasSubject: boolean
): () => void {
  const title = root.querySelector<HTMLElement>('h2')
  // On a touch screen, a field would open the keyboard.
  if (getLastInput() === 'touch') {
    title?.focus({ preventScroll: true })
    return () => {}
  }

  const field = !hasRecipient
    ? root.querySelector<HTMLElement>('input[data-field="to"]')
    : !hasSubject
      ? root.querySelector<HTMLElement>('input[name="subject"]')
      : root.querySelector<HTMLElement>(EDITOR)
  if (field) {
    field.focus({ preventScroll: true })
    return () => {}
  }

  // The editor is still loading: the title says which window it is, then the
  // text gets the focus unless the user moved on.
  title?.focus({ preventScroll: true })
  const observer = new MutationObserver(() => {
    const editor = root.querySelector<HTMLElement>(EDITOR)
    if (!editor) return
    observer.disconnect()
    if (document.activeElement === title) editor.focus({ preventScroll: true })
  })
  observer.observe(root, {
    childList: true,
    subtree: true,
    attributeFilter: ['contenteditable'],
  })
  return () => observer.disconnect()
}

/** The sidebar, rail and phone buttons all exist: the one on screen. */
function visibleCreateButton() {
  return Array.from(
    document.querySelectorAll<HTMLElement>('[data-create-button]')
  ).find((button) => button.offsetParent !== null || button.offsetWidth > 0)
}

let modalWindows = 0

/** Keeps the keyboard and screen readers out of the page a phone hides. */
function setPageInert(change: 1 | -1) {
  modalWindows += change
  document
    .querySelector<HTMLElement>('[data-app-shell]')
    ?.toggleAttribute('inert', modalWindows > 0)
}

interface UseComposeFocusOptions {
  draftId: string
  hasRecipient: boolean
  hasSubject: boolean
  isMinimized: boolean
  /** The window covers the whole page. */
  isModal: boolean
}

/**
 * Focus of a compose window: in the message when it opens or is restored, on
 * the restore button when it is minimized, back to what opened it when it
 * closes. Give the returned ref to the window.
 */
export function useComposeFocus({
  draftId,
  hasRecipient,
  hasSubject,
  isMinimized,
  isModal,
}: UseComposeFocusOptions) {
  const windowRef = useRef<HTMLDivElement | null>(null)
  const latest = useRef({ hasRecipient, hasSubject })
  useEffect(() => {
    latest.current = { hasRecipient, hasSubject }
  })

  useEffect(() => {
    if (!isModal) return
    setPageInert(1)
    return () => setPageInert(-1)
  }, [isModal])

  const cancelFocus = useRef(() => {})
  const focusMessage = useCallback(() => {
    const root = windowRef.current
    if (!root) return
    cancelFocus.current()
    cancelFocus.current = focusFirstEmptyField(
      root,
      latest.current.hasRecipient,
      latest.current.hasSubject
    )
  }, [])

  useEffect(() => {
    if (restoredDrafts.delete(draftId)) return
    const opener = outOfMenus(document.activeElement)
    const timer = setTimeout(focusMessage, SETTLE_MS)
    return () => {
      clearTimeout(timer)
      cancelFocus.current()
      focusIfLost(() =>
        opener instanceof HTMLElement &&
        opener !== document.body &&
        opener.isConnected
          ? opener
          : visibleCreateButton()
      )
    }
  }, [draftId, focusMessage])

  const wasMinimized = useRef(isMinimized)
  useEffect(() => {
    if (wasMinimized.current === isMinimized) return
    wasMinimized.current = isMinimized
    if (isMinimized) {
      windowRef.current
        ?.querySelector<HTMLElement>('[data-compose-restore]')
        ?.focus()
    } else {
      focusMessage()
    }
  }, [isMinimized, focusMessage])

  return windowRef
}
