'use client'

import { DEFAULT_CALENDAR_COLOR } from '@/features/calendars/calendars-types'
import { cn } from '@/lib/utils'
import { memo } from 'react'

type TaskCalendarDotProps = {
  id?: string
  /** Calendar name: tooltip and accessible name of the dot. */
  name: string
  color?: string | null
  className?: string
}

/** The calendar of a task as a round color dot, named by its tooltip. */
function TaskCalendarDot({ id, name, color, className }: TaskCalendarDotProps) {
  return (
    <span
      id={id}
      role="img"
      aria-label={name}
      title={name}
      data-testid="task-calendar-dot"
      className={cn('size-2.5 shrink-0 rounded-full', className)}
      style={{ backgroundColor: color ?? DEFAULT_CALENDAR_COLOR }}
    />
  )
}

export default memo(TaskCalendarDot)
