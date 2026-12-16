'use client'

import { Button } from '@/components/ui/button'
import {
  Ban,
  CalendarCheck,
  CalendarDays,
  CheckCheck,
  CircleDot,
  ClipboardList,
  Filter,
  PartyPopper,
  Plus,
  SearchX,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo } from 'react'

export type TaskEmptyVariant =
  | 'all'
  | 'all_done'
  | 'today'
  | 'upcoming'
  | 'overdue'
  | 'in_process'
  | 'completed'
  | 'cancelled'
  | 'search'
  | 'filtered'

type TaskEmptyStateProps = {
  variant?: TaskEmptyVariant
  onCreateClick: () => void
}

const ICONS: Record<TaskEmptyVariant, LucideIcon> = {
  all: ClipboardList,
  all_done: PartyPopper,
  today: Sun,
  upcoming: CalendarDays,
  overdue: CalendarCheck,
  in_process: CircleDot,
  completed: CheckCheck,
  cancelled: Ban,
  search: SearchX,
  filtered: Filter,
}

/** Views where an empty list is good news: no call to create a task first. */
const POSITIVE: TaskEmptyVariant[] = ['all_done', 'overdue', 'today']

function TaskEmptyState({
  variant = 'all',
  onCreateClick,
}: TaskEmptyStateProps) {
  const t = useTranslations('TASKS')
  const Icon = ICONS[variant]

  const titles: Record<TaskEmptyVariant, string> = {
    all: t('empty.all.title.string'),
    all_done: t('empty.all_done.title.string'),
    today: t('empty.today.title.string'),
    upcoming: t('empty.upcoming.title.string'),
    overdue: t('empty.overdue.title.string'),
    in_process: t('empty.in_process.title.string'),
    completed: t('empty.completed.title.string'),
    cancelled: t('empty.cancelled.title.string'),
    search: t('empty.search.title.string'),
    filtered: t('empty.filtered.title.string'),
  }
  const descriptions: Record<TaskEmptyVariant, string> = {
    all: t('empty.all.description.string'),
    all_done: t('empty.all_done.description.string'),
    today: t('empty.today.description.string'),
    upcoming: t('empty.upcoming.description.string'),
    overdue: t('empty.overdue.description.string'),
    in_process: t('empty.in_process.description.string'),
    completed: t('empty.completed.description.string'),
    cancelled: t('empty.cancelled.description.string'),
    search: t('empty.search.description.string'),
    filtered: t('empty.filtered.description.string'),
  }

  const showCreate =
    variant !== 'completed' && variant !== 'cancelled' && variant !== 'search'
  const positive = POSITIVE.includes(variant)

  return (
    <div
      data-testid="tasks-empty-state"
      data-variant={variant}
      className="flex flex-col items-center justify-center gap-5 px-4 py-20 text-center"
    >
      <div
        className={
          positive
            ? 'bg-primary/10 text-primary flex h-16 w-16 items-center justify-center rounded-2xl'
            : 'bg-muted text-muted-foreground flex h-16 w-16 items-center justify-center rounded-2xl'
        }
      >
        <Icon className="h-8 w-8" aria-hidden />
      </div>
      <div className="space-y-1.5">
        <p className="text-base font-semibold">{titles[variant]}</p>
        <p className="text-muted-foreground max-w-sm text-sm">
          {descriptions[variant]}
        </p>
      </div>
      {showCreate && (
        <Button
          type="button"
          variant={positive ? 'outline' : 'default'}
          onClick={onCreateClick}
        >
          <Plus className="mr-1.5 h-4 w-4" aria-hidden />
          {t('new_task.string')}
        </Button>
      )}
    </div>
  )
}

export default memo(TaskEmptyState)
