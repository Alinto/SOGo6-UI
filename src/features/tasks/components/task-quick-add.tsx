'use client'

import { Input } from '@/components/ui/input'
import { CALENDAR_EVENT_TITLE_MAX_LENGTH } from '@/features/calendars/calendar-constants'
import type { Calendar } from '@/features/calendars/calendars-types'
import { cn } from '@/lib/utils'
import { addDays, startOfDay } from 'date-fns'
import { CornerDownLeft, Loader2, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useState, type FormEvent } from 'react'
import type { TaskCreateBody, TaskListFilter } from '../tasks-types'
import { isClosedStatusView } from '../utils/task-list-filter'
import { statusChangeBody } from '../utils/task-status'

export const TASK_QUICK_ADD_INPUT_ID = 'tasks-quick-add-input'

type TaskQuickAddProps = {
  calendars: Calendar[]
  statusFilter: TaskListFilter
  selectedCalendarKey: string | null
  selectedCategory: string | null
  onCreate: (values: {
    calendarKey: string
    body: TaskCreateBody
  }) => Promise<unknown>
  className?: string
}

/** Due date matching the view the task is added from, so it stays visible. */
export function getQuickAddDue(
  filter: TaskListFilter,
  now: Date = new Date()
): string | null {
  if (filter === 'today') return startOfDay(now).toISOString()
  if (filter === 'upcoming') return startOfDay(addDays(now, 1)).toISOString()
  return null
}

function TaskQuickAdd({
  calendars,
  statusFilter,
  selectedCalendarKey,
  selectedCategory,
  onCreate,
  className,
}: TaskQuickAddProps) {
  const t = useTranslations('TASKS')
  const [title, setTitle] = useState('')
  const [pending, setPending] = useState(false)

  // The filtered calendar when it is writable, else the first writable one.
  const target =
    calendars.find((c) => (c.key ?? c.id) === selectedCalendarKey) ??
    calendars[0]
  const calendarKey = target ? (target.key ?? target.id ?? null) : null

  if (isClosedStatusView(statusFilter) || !calendarKey) return null

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const value = title.trim()
    if (!value || pending) return
    setPending(true)
    try {
      await onCreate({
        calendarKey,
        body: {
          title: value,
          due: getQuickAddDue(statusFilter),
          priority: 0,
          // Added from "In progress": starts in progress, so it stays visible.
          ...(statusFilter === 'in_process'
            ? statusChangeBody('in_process', 0)
            : { status: 'needs_action' as const, percent_complete: 0 }),
          categories: selectedCategory ? [selectedCategory] : [],
        },
      })
      setTitle('')
    } finally {
      setPending(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        'border-border bg-card focus-within:border-primary/60 focus-within:ring-primary/20 flex items-center gap-2 rounded-lg border px-3 shadow-xs transition-[border-color,box-shadow] focus-within:ring-2',
        className
      )}
      data-testid="tasks-quick-add"
    >
      {pending ? (
        <Loader2
          className="text-muted-foreground h-4 w-4 shrink-0 animate-spin"
          aria-hidden
        />
      ) : (
        <Plus className="text-primary h-4 w-4 shrink-0" aria-hidden />
      )}
      <Input
        id={TASK_QUICK_ADD_INPUT_ID}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder={t('quick_add.placeholder.string')}
        aria-label={t('quick_add.label.string')}
        maxLength={CALENDAR_EVENT_TITLE_MAX_LENGTH}
        autoComplete="off"
        className="h-11 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent"
        data-testid="tasks-quick-add-input"
      />
      {title.trim() && (
        <span className="text-muted-foreground hidden shrink-0 items-center gap-1 text-xs sm:flex">
          <CornerDownLeft className="h-3 w-3" aria-hidden />
          {t('quick_add.hint.string')}
        </span>
      )}
    </form>
  )
}

export default memo(TaskQuickAdd)
