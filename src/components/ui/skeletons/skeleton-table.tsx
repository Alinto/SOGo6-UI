import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { memo } from 'react'
import { primaryWidth, secondaryWidth } from './widths'

export interface SkeletonTableProps {
  rows?: number
  /** Text columns, the first one wider. */
  columns?: number
  /** Leading checkbox column. */
  selectable?: boolean
  /** Trailing actions column. */
  actions?: boolean
  /** Page title above the table. */
  title?: boolean
  /** Filter input and action button above the table. */
  toolbar?: boolean
  /** Row count and previous/next buttons below the table. */
  pagination?: boolean
  className?: string
  'data-testid'?: string
}

/** Placeholder of a data table (admin panel). */
function SkeletonTable({
  rows = 10,
  columns = 2,
  selectable = false,
  actions = true,
  title = true,
  toolbar = true,
  pagination = true,
  className,
  ...props
}: SkeletonTableProps) {
  const cells = (row: number) =>
    Array.from({ length: columns }, (_, col) => (
      <div key={col} className={cn('min-w-0', col === 0 ? 'flex-2' : 'flex-1')}>
        <Skeleton
          className={cn(
            'h-4',
            col === 0 ? primaryWidth(row) : secondaryWidth(row + col)
          )}
        />
      </div>
    ))

  return (
    <div
      data-slot="skeleton-table"
      className={cn('w-full p-4', className)}
      {...props}
    >
      {title && <Skeleton className="mb-4 h-7 w-48" />}
      {toolbar && (
        <div className="flex items-center gap-2 py-4">
          <Skeleton className="h-9 w-full max-w-sm" />
          <div className="flex-1" />
          <Skeleton className="h-9 w-24" />
        </div>
      )}
      <div className="overflow-hidden rounded-md border">
        <div className="bg-muted/50 flex h-11 items-center gap-4 border-b px-4">
          {selectable && <Skeleton className="h-4 w-4 shrink-0 rounded-sm" />}
          {Array.from({ length: columns }, (_, col) => (
            <div
              key={col}
              className={cn('min-w-0', col === 0 ? 'flex-2' : 'flex-1')}
            >
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
          {actions && <div className="w-8 shrink-0" />}
        </div>
        <div className="divide-y">
          {Array.from({ length: rows }, (_, row) => (
            <div key={row} className="flex h-12 items-center gap-4 px-4">
              {selectable && (
                <Skeleton className="h-4 w-4 shrink-0 rounded-sm" />
              )}
              {cells(row)}
              {actions && <Skeleton className="h-8 w-8 shrink-0" />}
            </div>
          ))}
        </div>
      </div>
      {pagination && (
        <div className="flex items-center justify-between py-4">
          <Skeleton className="h-4 w-32" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-20" />
          </div>
        </div>
      )}
    </div>
  )
}

export default memo(SkeletonTable)
