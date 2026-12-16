import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { memo } from 'react'
import { primaryWidth } from './widths'

export interface SkeletonDetailProps {
  /** Large avatar next to the title (contact). */
  avatar?: boolean
  /** Number of icon buttons in a toolbar above the header. */
  toolbar?: number
  /** Number of lines of each section, e.g. [1, 3, 2]. */
  sections?: number[]
  /** Leading icon of each section (event: clock, place, attendees…). */
  icons?: boolean
  className?: string
  'data-testid'?: string
}

/** Placeholder of a detail pane (contact, event). */
function SkeletonDetail({
  avatar = false,
  toolbar = 0,
  sections = [2, 3, 2],
  icons = true,
  className,
  ...props
}: SkeletonDetailProps) {
  return (
    <div
      data-slot="skeleton-detail"
      className={cn('h-full w-full space-y-6 p-6', className)}
      {...props}
    >
      {toolbar > 0 && (
        <div className="flex items-center gap-2">
          {Array.from({ length: toolbar }, (_, i) => (
            <Skeleton key={i} className="h-8 w-8 rounded-full" />
          ))}
        </div>
      )}
      <div className="flex items-center gap-4">
        {avatar && <Skeleton className="h-16 w-16 shrink-0 rounded-full" />}
        <div className="min-w-0 flex-1 space-y-3">
          <Skeleton className="h-7 w-1/2" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
      {sections.map((lines, section) => (
        <div key={section} className="flex items-start gap-3 border-t pt-6">
          {icons && <Skeleton className="mt-0.5 h-5 w-5 shrink-0" />}
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-28" />
            {Array.from({ length: lines }, (_, line) => (
              <Skeleton
                key={line}
                className={cn('h-4', primaryWidth(section + line))}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default memo(SkeletonDetail)
