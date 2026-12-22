'use client'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Calendar } from '@/features/calendars/calendars-types'
import { DEFAULT_CALENDAR_COLOR } from '@/features/calendars/calendars-types'
import TaskCompleteCheckbox from '@/features/tasks/components/task-complete-checkbox'
import TaskDueChip from '@/features/tasks/components/task-due-chip'
import TaskPriorityFlag from '@/features/tasks/components/task-priority-flag'
import TaskProgressRing from '@/features/tasks/components/task-progress-ring'
import TaskSelectCheckbox from '@/features/tasks/components/task-select-checkbox'
import type { Task } from '@/features/tasks/tasks-types'
import { getDisplayTaskProgress } from '@/features/tasks/utils/task-progress'
import type { SubtaskProgress } from '@/features/tasks/utils/task-relations'
import { cn } from '@/lib/utils'
import { ListChecks, MoreHorizontal, Pencil, Tag, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useCallback, useId, useMemo, type MouseEvent } from 'react'

type TaskItemProps = {
  task: Task
  calendars: Calendar[]
  onToggleComplete: (task: Task) => Promise<void>
  /** Open the task (detail panel). */
  onEdit: (taskKey: string) => void
  onDelete: (taskKey: string) => void
  selectionMode?: boolean
  isSelected?: boolean
  /** Task currently shown in the detail panel. */
  isActive?: boolean
  subtaskProgress?: SubtaskProgress
  /** Hide the calendar name (list already scoped or grouped by calendar). */
  hideCalendar?: boolean
  onToggleSelection?: (taskKey: string) => void
}

const MAX_VISIBLE_LABELS = 2

function TaskItem({
  task,
  calendars,
  onToggleComplete,
  onEdit,
  onDelete,
  selectionMode = false,
  isSelected = false,
  isActive = false,
  subtaskProgress,
  hideCalendar = false,
  onToggleSelection,
}: TaskItemProps) {
  const t = useTranslations('TASKS')
  const detailsId = useId()
  const dueId = useId()
  const taskKey = task.key ?? task.id ?? ''

  const calendar = useMemo(() => {
    const key = task.calendar_key ?? task.calendar_id
    return calendars.find((c) => (c.key ?? c.id) === key)
  }, [calendars, task.calendar_key, task.calendar_id])
  const calendarName =
    calendar?.name ?? task.calendar_key ?? task.calendar_id ?? ''

  const isCompleted = task.status === 'completed'
  const isCancelled = task.status === 'cancelled'
  const isDone = isCompleted || isCancelled
  const progressPercent = useMemo(() => getDisplayTaskProgress(task), [task])
  const labels = task.categories ?? []
  const description = task.description?.trim()

  const handleToggle = useCallback(
    () => onToggleComplete(task),
    [onToggleComplete, task]
  )

  const handleRowClick = useCallback(() => {
    if (!taskKey) return
    if (selectionMode) {
      onToggleSelection?.(taskKey)
      return
    }
    onEdit(taskKey)
  }, [onEdit, onToggleSelection, selectionMode, taskKey])

  const stop = (event: MouseEvent) => event.stopPropagation()

  const handleSelectionCheckboxChange = useCallback(
    (checked: boolean | 'indeterminate') => {
      if (!taskKey) return
      const shouldSelect = checked === true
      if (shouldSelect !== isSelected) {
        onToggleSelection?.(taskKey)
      }
    },
    [isSelected, onToggleSelection, taskKey]
  )

  return (
    <li
      data-testid={`task-item-${taskKey}`}
      data-focus-item={taskKey}
      data-active={isActive || undefined}
      className="group/task relative"
    >
      {/* The whole row is clickable; the title is its button for the keyboard
          and screen readers, and its click reaches the row. */}
      <div
        onClick={handleRowClick}
        className={cn(
          'flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 transition-colors',
          'hover:bg-muted/60 has-[[data-task-open]:focus-visible]:ring-ring has-[[data-task-open]:focus-visible]:ring-2',
          isActive && 'bg-primary/10 hover:bg-primary/10',
          isSelected && 'bg-primary/10 ring-primary/30 ring-1'
        )}
      >
        <div className="pt-0.5" onClick={stop}>
          {selectionMode ? (
            <TaskSelectCheckbox
              checked={isSelected}
              label={task.title}
              data-testid="task-select-checkbox"
              onCheckedChange={handleSelectionCheckboxChange}
            />
          ) : (
            <TaskCompleteCheckbox
              completed={isCompleted}
              label={task.title}
              onToggle={handleToggle}
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <TaskPriorityFlag priority={task.priority} className="shrink-0" />
            <button
              type="button"
              data-task-open
              aria-describedby={`${detailsId} ${dueId}`}
              aria-pressed={selectionMode ? isSelected : undefined}
              aria-current={isActive || undefined}
              className={cn(
                'min-w-0 cursor-pointer truncate text-left text-sm font-medium outline-hidden transition-[color,text-decoration-color] duration-300',
                isDone &&
                  'text-muted-foreground decoration-muted-foreground/60 line-through'
              )}
            >
              {task.title}
            </button>
          </div>

          {description && (
            <p
              className="text-muted-foreground mt-0.5 line-clamp-1 text-xs"
              data-testid="task-item-description"
            >
              {description}
            </p>
          )}

          <div
            id={detailsId}
            className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs empty:hidden"
          >
            {/* On phones the due date joins the meta line so the title keeps its width. */}
            <TaskDueChip
              due={task.due}
              isDone={isDone}
              className="sm:hidden"
              data-testid="task-due-chip-compact"
            />
            {task.status === 'in_process' && progressPercent !== null && (
              <span className="inline-flex items-center gap-1">
                <TaskProgressRing value={progressPercent} />
                {t('status.in_process.string')}
              </span>
            )}
            {isCancelled && <span>{t('status.cancelled.string')}</span>}

            {subtaskProgress && subtaskProgress.total > 0 && (
              <span
                className="inline-flex items-center gap-1"
                data-testid="task-item-subtasks"
              >
                <ListChecks className="h-3.5 w-3.5" aria-hidden />
                {t('subtasks_count.string', {
                  done: subtaskProgress.done,
                  total: subtaskProgress.total,
                })}
              </span>
            )}

            {labels.slice(0, MAX_VISIBLE_LABELS).map((label) => (
              <span
                key={label}
                className="bg-muted text-foreground/80 inline-flex max-w-32 items-center gap-1 rounded px-1.5 py-0.5"
              >
                <Tag className="h-3 w-3 shrink-0" aria-hidden />
                <span className="truncate">{label}</span>
              </span>
            ))}
            {labels.length > MAX_VISIBLE_LABELS && (
              <span>
                {t('labels.more.string', {
                  count: labels.length - MAX_VISIBLE_LABELS,
                })}
              </span>
            )}

            {!hideCalendar && calendarName && (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: calendar?.color ?? DEFAULT_CALENDAR_COLOR,
                  }}
                  aria-hidden
                />
                <span className="truncate">{calendarName}</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <TaskDueChip
            id={dueId}
            due={task.due}
            isDone={isDone}
            className="hidden sm:inline-flex"
          />

          {!selectionMode && (
            <div onClick={stop}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 opacity-100 transition-opacity data-[state=open]:opacity-100 md:opacity-0 md:group-focus-within/task:opacity-100 md:group-hover/task:opacity-100"
                    aria-label={t('detail.more_actions_named.string', {
                      title: task.title,
                    })}
                    data-testid="task-item-menu"
                  >
                    <MoreHorizontal className="h-4 w-4" aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => taskKey && onEdit(taskKey)}>
                    <Pencil className="mr-2 h-4 w-4" aria-hidden />
                    {t('actions.edit.string')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onSelect={() => taskKey && onDelete(taskKey)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                    {t('actions.delete.string')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>
    </li>
  )
}

export default memo(TaskItem)
