'use client'

import { useLatest } from '@/hooks/use-latest'
import { useEffect } from 'react'

export interface TaskShortcutHandlers {
  /** "n": new task. */
  onNew: () => void
  /** "/": focus the search field. */
  onSearch: () => void
  /** "x": toggle completion of the open task. */
  onToggleOpenTask?: () => void
  /** "Escape": close the detail panel or leave selection mode. */
  onEscape?: () => void
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

/** A modal or menu owns the keyboard while it is open. */
function hasOpenOverlay(): boolean {
  return Boolean(
    document.querySelector(
      '[role="dialog"][data-state="open"], [role="alertdialog"], [role="menu"]'
    )
  )
}

/** Keyboard shortcuts of the tasks page. Ignored while typing or in a dialog. */
export function useTaskShortcuts(handlers: TaskShortcutHandlers) {
  const ref = useLatest(handlers)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
        return
      }
      if (event.key === 'Escape') {
        if (!hasOpenOverlay()) ref.current.onEscape?.()
        return
      }
      if (isTypingTarget(event.target) || hasOpenOverlay()) return

      switch (event.key) {
        case 'n':
          event.preventDefault()
          ref.current.onNew()
          break
        case '/':
          event.preventDefault()
          ref.current.onSearch()
          break
        case 'x':
          if (ref.current.onToggleOpenTask) {
            event.preventDefault()
            ref.current.onToggleOpenTask()
          }
          break
        default:
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [ref])
}
