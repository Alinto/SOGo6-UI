'use client'

import { cn } from '@/lib/utils'
import { CalendarClock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo } from 'react'
import { useTaskDueFormatter } from '../hooks/use-task-due-label'
import { getDueToneClassName } from '../utils/task-due-label'

type TaskDueChipProps = {
  id?: string
  due: string | null | undefined
  isDone?: boolean
  className?: string
  'data-testid'?: string
}

function TaskDueChip({
  id,
  due,
  isDone = false,
  className,
  'data-testid': testId = 'task-due-chip',
}: TaskDueChipProps) {
  const t = useTranslations('TASKS')
  const formatDue = useTaskDueFormatter()
  const label = formatDue(due, isDone)
  if (!label) return null

  return (
    <span
      id={id}
      data-testid={testId}
      data-tone={label.tone}
      title={label.full}
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap',
        getDueToneClassName(label.tone),
        className
      )}
    >
      <CalendarClock className="h-3 w-3" aria-hidden />
      {label.tone === 'overdue' && (
        // Otherwise only told by the colour.
        <span className="sr-only">{t('overdue.string')}</span>
      )}
      {label.label}
      {label.time && <span className="opacity-80">{label.time}</span>}
    </span>
  )
}

export default memo(TaskDueChip)
