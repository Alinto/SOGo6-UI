'use client'

import {
  DAY_BY_CALENDAR_VIEW,
  type CalendarViewMode,
} from '@/features/calendars/utils/calendar-view-mode'
import { hasOpenOverlay } from '@/features/calendars/utils/open-overlay'
import { useLatest } from '@/hooks/use-latest'
import { useEffect } from 'react'
import { Views } from 'react-big-calendar'

export interface CalendarShortcutHandlers {
  onCreate: () => void
  onToday: () => void
  onPrevious: () => void
  onNext: () => void
  onViewChange: (view: CalendarViewMode) => void
}

const VIEW_KEYS: Record<string, CalendarViewMode> = {
  d: Views.DAY,
  w: Views.WEEK,
  m: Views.MONTH,
  a: Views.AGENDA,
  b: DAY_BY_CALENDAR_VIEW,
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/**
 * Single-key shortcuts of the calendar page: n (new), t (today), j / k
 * (next / previous), d w m a b (views). Ignored while typing, with a
 * modifier, or when something is open above the grid.
 */
export function useCalendarShortcuts(
  handlers: CalendarShortcutHandlers,
  enabled: boolean
) {
  const ref = useLatest(handlers)

  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isTypingTarget(event.target) ||
        hasOpenOverlay()
      ) {
        return
      }

      const key = event.key.toLowerCase()
      const view = VIEW_KEYS[key]
      if (view) {
        event.preventDefault()
        ref.current.onViewChange(view)
        return
      }
      const action = {
        n: ref.current.onCreate,
        t: ref.current.onToday,
        j: ref.current.onNext,
        k: ref.current.onPrevious,
      }[key]
      if (!action) return
      event.preventDefault()
      action()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled, ref])
}
