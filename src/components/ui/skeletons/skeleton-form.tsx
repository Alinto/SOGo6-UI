import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { memo } from 'react'
import { primaryWidth, secondaryWidth } from './widths'

export interface SkeletonFormProps {
  /** Number of rows of each section, e.g. [3, 2] for two sections. */
  sections?: number[]
  /**
   * `rows`: settings cards, a label and a hint on the left, a control on the
   * right. `fields`: a label above a full-width input (dialogs, editors).
   */
  layout?: 'rows' | 'fields'
  /** Control at the end of a `rows` row. */
  control?: 'switch' | 'select'
  /** Title above each section. */
  titles?: boolean
  className?: string
  'data-testid'?: string
}

/** Placeholder of a form, shaped like the real one so nothing jumps on load. */
function SkeletonForm({
  sections = [3, 2],
  layout = 'rows',
  control = 'switch',
  titles = true,
  className,
  ...props
}: SkeletonFormProps) {
  return (
    <div
      data-slot="skeleton-form"
      className={cn('w-full space-y-8', className)}
      {...props}
    >
      {sections.map((rows, section) => (
        <div key={section} className="space-y-3">
          {titles && <Skeleton className="h-5 w-32" />}
          {layout === 'rows' ? (
            <div className="divide-y rounded-xl border">
              {Array.from({ length: rows }, (_, row) => (
                <div
                  key={row}
                  className="flex items-center justify-between gap-8 px-4 py-4 sm:px-5"
                >
                  <div className="flex-1 space-y-2">
                    <Skeleton className={cn('h-4', secondaryWidth(row + 3))} />
                    <Skeleton className={cn('h-3', primaryWidth(row))} />
                  </div>
                  {control === 'switch' ? (
                    <Skeleton className="h-5 w-9 shrink-0 rounded-full" />
                  ) : (
                    <Skeleton className="h-9 w-40 shrink-0" />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {Array.from({ length: rows }, (_, row) => (
                <div key={row} className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-9 w-full" />
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default memo(SkeletonForm)
