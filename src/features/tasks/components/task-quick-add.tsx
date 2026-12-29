'use client'

import { Input } from '@/components/ui/input'
import Spinner from '@/components/ui/spinner'
import { CALENDAR_EVENT_TITLE_MAX_LENGTH } from '@/features/calendars/calendar-constants'
import type { Calendar } from '@/features/calendars/calendars-types'
import { isSharedWithMe } from '@/features/calendars/utils/calendar-source-type'
import { useIsOtherOwner } from '@/hooks/use-is-other-owner'
import { cn } from '@/lib/utils'
import { addDays, startOfDay } from 'date-fns'
import { CornerDownLeft, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useState, type FormEvent } from 'react'
import type { TaskCreateBody, TaskListFilter } from '../tasks-types'
import { isClosedStatusView } from '../utils/task-list-filter'
import { statusChangeBody } from '../utils/task-status'
import TaskCalendarDot from './task-calendar-dot'

export const TASK_QUICK_ADD_INPUT_ID = 'tasks-quick-add-input'
const CALENDAR_HINT_ID = 'tasks-quick-add-calendar'

type TaskQuickAddProps = {
  /** Calendar of the new task (a checked writable one); none hides the field. */
  calendar: Calendar | null
  statusFilter: TaskListFilter
  /** Labels the list is filtered on: a new task gets them, so it stays shown. */
  labelFilter: string[]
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
  calendar,
  statusFilter,
  labelFilter,
  onCreate,
  className,
}: TaskQuickAddProps) {
  const t = useTranslations('TASKS')
  const [title, setTitle] = useState('')
  const [pending, setPending] = useState(false)
  const isOtherOwner = useIsOtherOwner()

  const calendarKey = calendar ? (calendar.key ?? calendar.id ?? null) : null

  if (isClosedStatusView(statusFilter) || !calendar || !calendarKey) return null

  // Named as in the sidebar: a shared calendar with its owner.
  const calendarName =
    calendar.owner && isSharedWithMe(calendar, isOtherOwner)
      ? `${calendar.name} - ${calendar.owner}`
      : calendar.name
  const calendarHint = t('quick_add.calendar.string', {
    calendar: calendarName,
  })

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
          categories: labelFilter,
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
        <Spinner className="text-muted-foreground" />
      ) : (
        <Plus className="text-primary h-4 w-4 shrink-0" aria-hidden />
      )}
      <Input
        id={TASK_QUICK_ADD_INPUT_ID}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder={t('quick_add.placeholder.string')}
        aria-label={t('quick_add.label.string')}
        aria-describedby={CALENDAR_HINT_ID}
        maxLength={CALENDAR_EVENT_TITLE_MAX_LENGTH}
        autoComplete="off"
        className="h-11 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent"
        data-testid="tasks-quick-add-input"
      />
      {/* Where the task goes: it may be a calendar shared with others. */}
      <span
        id={CALENDAR_HINT_ID}
        title={calendarHint}
        className="text-muted-foreground flex max-w-[40%] min-w-0 shrink-0 items-center gap-1.5 text-xs"
        data-testid="tasks-quick-add-calendar"
      >
        <span className="sr-only">{calendarHint}</span>
        <span aria-hidden className="contents">
          <TaskCalendarDot name={calendarName} color={calendar.color} />
          <span className="truncate">{calendarName}</span>
        </span>
      </span>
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
