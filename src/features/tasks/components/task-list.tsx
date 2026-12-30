'use client'

import { Button } from '@/components/ui/button'
import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonList from '@/components/ui/skeletons/skeleton-list'
import type { Calendar } from '@/features/calendars/calendars-types'
import type { Task } from '@/features/tasks/tasks-types'
import type { TaskGroup } from '@/features/tasks/utils/task-grouping'
import {
  getTaskUid,
  type SubtaskProgress,
} from '@/features/tasks/utils/task-relations'
import { useListFocus } from '@/hooks/use-list-focus'
import { cn } from '@/lib/utils'
import { AlertCircle } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo } from 'react'
import TaskEmptyState, { type TaskEmptyVariant } from './task-empty-state'
import TaskItem from './task-item'
import { TASK_QUICK_ADD_INPUT_ID } from './task-quick-add'

type TaskListProps = {
  groups: TaskGroup[]
  calendars: Calendar[]
  isLoading: boolean
  /** The task request failed: show an error, never the empty state. */
  isError?: boolean
  onRetry?: () => void
  onToggleComplete: (task: Task) => Promise<void>
  onEdit: (taskKey: string) => void
  onDelete: (taskKey: string) => void
  onCreateClick: () => void
  emptyVariant?: TaskEmptyVariant
  activeTaskKey?: string | null
  subtaskProgress?: Map<string, SubtaskProgress>
  hideCalendar?: boolean
  selectionMode?: boolean
  selectedTaskKeys?: string[]
  onToggleSelection?: (taskKey: string) => void
}

function TaskListSkeleton() {
  return (
    <LoadingRegion data-testid="tasks-list-skeleton">
      <SkeletonList
        rows={6}
        avatar="check"
        rowClassName="items-start px-3 py-2.5"
      />
    </LoadingRegion>
  )
}

function TaskListError({ onRetry }: { onRetry?: () => void }) {
  const t = useTranslations('TASKS')

  return (
    <div
      role="alert"
      data-testid="tasks-error-state"
      className="flex flex-col items-center justify-center gap-4 py-16 text-center"
    >
      <AlertCircle className="text-destructive h-12 w-12 opacity-60" />
      <div className="space-y-1">
        <p className="text-sm font-medium">{t('load_error.title.string')}</p>
        <p className="text-muted-foreground max-w-sm text-xs">
          {t('load_error.description.string')}
        </p>
      </div>
      {onRetry && (
        <Button type="button" variant="outline" onClick={onRetry}>
          {t('load_error.retry.string')}
        </Button>
      )}
    </div>
  )
}

function useGroupTitle() {
  const t = useTranslations('TASKS')
  return (group: TaskGroup): string | null => {
    switch (group.kind) {
      case 'date':
        switch (group.dateGroup) {
          case 'overdue':
            return t('groups.overdue.string')
          case 'today':
            return t('groups.today.string')
          case 'tomorrow':
            return t('groups.tomorrow.string')
          case 'this_week':
            return t('groups.this_week.string')
          case 'later':
            return t('groups.later.string')
          case 'completed':
            return t('groups.completed.string')
          default:
            return t('groups.no_date.string')
        }
      case 'priority':
        switch (group.priority) {
          case 'high':
            return t('priority.high.string')
          case 'medium':
            return t('priority.medium.string')
          case 'low':
            return t('priority.low.string')
          default:
            return t('priority.none.string')
        }
      case 'calendar':
        return group.label ?? null
      default:
        return null
    }
  }
}

/** The quick add field, shown above the list by the tasks page. */
const QUICK_ADD_REF = {
  get current() {
    return document.getElementById(TASK_QUICK_ADD_INPUT_ID)
  },
}

function TaskList({
  groups,
  calendars,
  isLoading,
  isError = false,
  onRetry,
  onToggleComplete,
  onEdit,
  onDelete,
  onCreateClick,
  emptyVariant = 'all',
  activeTaskKey = null,
  subtaskProgress,
  hideCalendar = false,
  selectionMode = false,
  selectedTaskKeys = [],
  onToggleSelection,
}: TaskListProps) {
  const groupTitle = useGroupTitle()
  const listRef = useListFocus<HTMLDivElement>({
    fallbackRef: QUICK_ADD_REF,
    target: '[data-task-open]',
  })

  if (isLoading) {
    return <TaskListSkeleton />
  }

  if (isError) {
    return <TaskListError onRetry={onRetry} />
  }

  if (groups.every((group) => group.tasks.length === 0)) {
    return (
      <TaskEmptyState variant={emptyVariant} onCreateClick={onCreateClick} />
    )
  }

  return (
    <div
      ref={listRef}
      className="animate-content-in space-y-5"
      data-testid="tasks-list"
    >
      {groups.map((group) => {
        const title = groupTitle(group)
        return (
          <section
            key={group.id}
            aria-label={title ?? undefined}
            data-testid={`tasks-group-${group.id}`}
          >
            {title && (
              <h2
                className={cn(
                  'bg-background/95 supports-[backdrop-filter]:bg-background/80 sticky top-0 z-[1] flex items-center gap-2 px-3 py-1.5 text-xs font-semibold tracking-wide uppercase backdrop-blur',
                  group.dateGroup === 'overdue'
                    ? 'text-destructive'
                    : 'text-muted-foreground'
                )}
              >
                {group.kind === 'calendar' && group.color && (
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: group.color }}
                    aria-hidden
                  />
                )}
                <span>{title}</span>
                <span className="text-muted-foreground/70 font-normal">
                  {group.tasks.length}
                </span>
              </h2>
            )}
            <ul className="divide-border/60 divide-y">
              {group.tasks.map((task) => {
                const key = task.key ?? task.id ?? ''
                const uid = getTaskUid(task)
                return (
                  <TaskItem
                    key={key}
                    task={task}
                    calendars={calendars}
                    onToggleComplete={onToggleComplete}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    selectionMode={selectionMode}
                    isSelected={selectedTaskKeys.includes(key)}
                    isActive={activeTaskKey === key}
                    subtaskProgress={
                      uid ? subtaskProgress?.get(uid) : undefined
                    }
                    hideCalendar={hideCalendar || group.kind === 'calendar'}
                    onToggleSelection={onToggleSelection}
                  />
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

export default memo(TaskList)
