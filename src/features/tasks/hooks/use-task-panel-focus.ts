'use client'

import { focusIfLost, makeFocusable } from '@/lib/a11y/focus'
import { getLastInput } from '@/lib/a11y/last-input'
import { useEffect, useRef } from 'react'
import { TASK_QUICK_ADD_INPUT_ID } from '../components/task-quick-add'

/**
 * Focus of the task panel shown beside the list: in the panel when a task is
 * opened with the keyboard, back to what opened it when it closes. In the
 * narrow layout the panel is a sheet, which does this itself.
 */
export function useTaskPanelFocus(taskKey: string | null, isBeside: boolean) {
  const panelRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const previousKey = useRef(taskKey)

  useEffect(() => {
    if (previousKey.current === taskKey) return
    previousKey.current = taskKey
    if (!isBeside) return

    const getPanel = () => {
      const panel = panelRef.current?.querySelector<HTMLElement>('aside')
      return panel ? makeFocusable(panel) : null
    }

    if (taskKey) {
      const active = document.activeElement
      const isInPanel = panelRef.current?.contains(active)
      if (active instanceof HTMLElement && active !== document.body) {
        if (!isInPanel) openerRef.current = active
        if (getLastInput() === 'other') getPanel()?.focus()
        return
      }
      return focusIfLost(getPanel)
    }

    const opener = openerRef.current
    openerRef.current = null
    return focusIfLost(() =>
      opener?.isConnected
        ? opener
        : // Its task was deleted.
          (document.querySelector<HTMLElement>('[data-task-open]') ??
          document.getElementById(TASK_QUICK_ADD_INPUT_ID))
    )
  }, [isBeside, taskKey])

  return panelRef
}
