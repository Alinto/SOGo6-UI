import type { Locale } from 'date-fns'
import {
  differenceInCalendarDays,
  format,
  isSameYear,
  parseISO,
} from 'date-fns'

export type TaskDueTone = 'overdue' | 'today' | 'soon' | 'later' | 'done'

export type TaskDueLabelKey = 'today' | 'tomorrow' | 'yesterday'

export interface TaskDueLabel {
  /** Short, human label: "Today", "Tomorrow", "Friday", "12 Jan", "12 Jan 2027". */
  label: string
  /** "14:30" when the due date carries a time other than midnight. */
  time: string | null
  tone: TaskDueTone
  /** Full date, for a title / tooltip. */
  full: string
}

/** True when the ISO date has a wall-clock time other than 00:00 (local). */
export function hasTimeComponent(date: Date): boolean {
  return date.getHours() !== 0 || date.getMinutes() !== 0
}

/**
 * Relative, locale-aware due label. `relativeLabel` turns the three relative
 * keys into translated text, so this stays free of next-intl.
 */
export function formatTaskDue(
  due: string | null | undefined,
  options: {
    locale: Locale
    relativeLabel: (key: TaskDueLabelKey) => string
    now?: Date
    isDone?: boolean
  }
): TaskDueLabel | null {
  if (!due) return null
  let date: Date
  try {
    date = parseISO(due)
  } catch {
    return null
  }
  if (Number.isNaN(date.getTime())) return null

  const now = options.now ?? new Date()
  const { locale } = options
  const days = differenceInCalendarDays(date, now)

  let label: string
  if (days === 0) label = options.relativeLabel('today')
  else if (days === 1) label = options.relativeLabel('tomorrow')
  else if (days === -1) label = options.relativeLabel('yesterday')
  else if (days > 1 && days < 7) label = format(date, 'EEEE', { locale })
  else if (isSameYear(date, now)) label = format(date, 'd MMM', { locale })
  else label = format(date, 'd MMM yyyy', { locale })

  const time = hasTimeComponent(date) ? format(date, 'p', { locale }) : null

  let tone: TaskDueTone
  if (options.isDone) tone = 'done'
  else if (days < 0) tone = 'overdue'
  else if (days === 0) tone = 'today'
  else if (days < 7) tone = 'soon'
  else tone = 'later'

  return {
    label,
    time,
    tone,
    full: format(date, time ? 'PPPPp' : 'PPPP', { locale }),
  }
}

/** Tailwind classes for the due chip, by tone. */
export function getDueToneClassName(tone: TaskDueTone): string {
  switch (tone) {
    case 'overdue':
      return 'text-destructive bg-destructive/10'
    case 'today':
      return 'text-warning bg-warning/10'
    case 'soon':
      return 'text-primary bg-primary/10'
    case 'done':
      return 'text-muted-foreground bg-muted'
    default:
      return 'text-muted-foreground bg-muted/60'
  }
}
