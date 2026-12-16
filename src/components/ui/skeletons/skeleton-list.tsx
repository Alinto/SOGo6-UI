import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { memo } from 'react'
import { primaryWidth, secondaryWidth } from './widths'

export interface SkeletonListProps {
  /** Number of placeholder rows. */
  rows?: number
  /** Leading checkbox (selectable lists). */
  checkbox?: boolean
  /** Leading avatar, icon, or round checkbox (tasks). */
  avatar?: 'circle' | 'square' | 'check' | false
  /**
   * Text of a row: one line, two stacked lines (title + detail), or two
   * blocks side by side (sender + subject of the mail list).
   */
  text?: 'single' | 'stacked' | 'inline'
  /** Short block at the end of a row (date, count). */
  meta?: boolean
  /** Separator lines between rows. */
  divided?: boolean
  className?: string
  rowClassName?: string
  'data-testid'?: string
}

/** Placeholder of a list (mails, contacts, tasks, events). */
function SkeletonList({
  rows = 8,
  checkbox = false,
  avatar = 'circle',
  text = 'stacked',
  meta = false,
  divided = false,
  className,
  rowClassName,
  ...props
}: SkeletonListProps) {
  return (
    <ul
      data-slot="skeleton-list"
      className={cn('flex w-full flex-col', divided && 'divide-y', className)}
      {...props}
    >
      {Array.from({ length: rows }, (_, i) => (
        <li
          key={i}
          className={cn('flex items-center gap-3 px-4 py-3', rowClassName)}
        >
          {checkbox && <Skeleton className="h-4 w-4 shrink-0 rounded-sm" />}
          {avatar && (
            <Skeleton
              className={cn(
                'shrink-0',
                avatar === 'check' ? 'h-5 w-5 rounded-full' : 'h-8 w-8',
                avatar === 'circle' && 'rounded-full'
              )}
            />
          )}
          {text === 'inline' ? (
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <Skeleton className="h-4 w-32 shrink-0" />
              <Skeleton className={cn('h-4', primaryWidth(i))} />
            </div>
          ) : (
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className={cn('h-4', primaryWidth(i))} />
              {text === 'stacked' && (
                <Skeleton className={cn('h-3', secondaryWidth(i))} />
              )}
            </div>
          )}
          {meta && <Skeleton className="h-3 w-12 shrink-0" />}
        </li>
      ))}
    </ul>
  )
}

export default memo(SkeletonList)
