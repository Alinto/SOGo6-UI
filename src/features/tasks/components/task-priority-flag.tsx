'use client'

import { cn } from '@/lib/utils'
import { Flag } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo } from 'react'
import { getPriorityLevel, type PriorityLevel } from '../utils/task-priority'

export function getPriorityFlagClassName(level: PriorityLevel): string {
  switch (level) {
    case 'high':
      return 'text-destructive fill-destructive/20'
    case 'medium':
      return 'text-warning fill-warning/20'
    case 'low':
      return 'text-info fill-info/20'
    default:
      return 'text-muted-foreground/50'
  }
}

type TaskPriorityFlagProps = {
  priority: number | undefined
  /** Show the level name next to the flag. */
  withLabel?: boolean
  className?: string
}

function TaskPriorityFlag({
  priority,
  withLabel = false,
  className,
}: TaskPriorityFlagProps) {
  const t = useTranslations('TASKS')
  const level = getPriorityLevel(priority)
  if (level === 'none' && !withLabel) return null

  const labels: Record<PriorityLevel, string> = {
    high: t('priority.high.string'),
    medium: t('priority.medium.string'),
    low: t('priority.low.string'),
    none: t('priority.none.string'),
  }

  return (
    <span
      className={cn('inline-flex items-center gap-1 text-xs', className)}
      title={labels[level]}
      data-testid="task-priority-flag"
      data-level={level}
    >
      <Flag
        className={cn('h-3.5 w-3.5', getPriorityFlagClassName(level))}
        aria-hidden
      />
      {withLabel ? (
        <span>{labels[level]}</span>
      ) : (
        <span className="sr-only">{labels[level]}</span>
      )}
    </span>
  )
}

export default memo(TaskPriorityFlag)
