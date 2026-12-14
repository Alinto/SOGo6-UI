'use client'

import { cn } from '@/lib/utils'
import { memo } from 'react'

type TaskProgressRingProps = {
  value: number
  size?: number
  className?: string
}

const STROKE = 2.5

/** Small circular progress, readable next to inline text. */
function TaskProgressRing({ value, size = 14, className }: TaskProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, value))
  const radius = (size - STROKE) / 2
  const circumference = 2 * Math.PI * radius

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={cn('-rotate-90 shrink-0', className)}
      role="img"
      aria-label={`${clamped}%`}
      data-testid="task-progress-ring"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={STROKE}
        className="stroke-muted-foreground/25"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - clamped / 100)}
        className="stroke-primary transition-[stroke-dashoffset] duration-300"
      />
    </svg>
  )
}

export default memo(TaskProgressRing)
