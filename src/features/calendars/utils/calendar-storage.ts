import { Views } from 'react-big-calendar'
import {
  DAY_BY_CALENDAR_VIEW,
  type CalendarViewMode,
} from './calendar-view-mode'

const VIEW_KEY = 'sogo.calendar.view'
const SHORTCUTS_KEY = 'sogo.calendar.shortcuts'

const STORED_VIEWS: readonly string[] = [
  Views.DAY,
  Views.WEEK,
  Views.MONTH,
  Views.AGENDA,
  DAY_BY_CALENDAR_VIEW,
]

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    // Storage blocked by the browser: fall back to the defaults.
    return null
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Same: the choice then lasts until the page is closed.
  }
}

/** Last view used on this device, null when none or no longer offered. */
export function readStoredView(): CalendarViewMode | null {
  const value = read(VIEW_KEY)
  return value && STORED_VIEWS.includes(value)
    ? (value as CalendarViewMode)
    : null
}

export function storeView(view: CalendarViewMode) {
  write(VIEW_KEY, view)
}

/** Single-key shortcuts are on unless turned off on this device. */
export function readShortcutsEnabled(): boolean {
  return read(SHORTCUTS_KEY) !== 'off'
}

export function storeShortcutsEnabled(enabled: boolean) {
  write(SHORTCUTS_KEY, enabled ? 'on' : 'off')
}
