import { Skeleton } from '@/components/ui/skeleton'
import LoadingRegion from '@/components/ui/skeletons/loading-region'
import { memo } from 'react'

const WEEKS = 5
const WEEK_DAYS = 7

/** Month of the sidebar while it loads: title, weekdays, then the days. */
function MiniCalendarSkeleton() {
  return (
    <LoadingRegion className="p-1" data-testid="mini-calendar-skeleton">
      <div className="flex h-7 items-center justify-center">
        <Skeleton className="h-4 w-28" />
      </div>
      <div className="mt-2 grid grid-cols-7 justify-items-center">
        {Array.from({ length: (WEEKS + 1) * WEEK_DAYS }, (_, i) => (
          <span
            key={i}
            className="flex h-[2.125rem] w-full items-center justify-center"
          >
            <Skeleton className={i < WEEK_DAYS ? 'h-2.5 w-4' : 'size-5'} />
          </span>
        ))}
      </div>
    </LoadingRegion>
  )
}

export default memo(MiniCalendarSkeleton)
