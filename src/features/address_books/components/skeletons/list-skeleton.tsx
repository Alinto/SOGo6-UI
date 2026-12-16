import { Skeleton } from '@/components/ui/skeleton'
import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonList from '@/components/ui/skeletons/skeleton-list'
import { memo } from 'react'

/** Contact list while an address book loads: title, count, contact rows. */
function ListSkeleton() {
  return (
    <LoadingRegion data-testid="list-skeleton" className="p-4">
      <div className="flex items-center justify-between gap-4 pb-3">
        <div className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-8 w-8" />
        </div>
      </div>
      <SkeletonList rows={10} rowClassName="px-2" />
    </LoadingRegion>
  )
}

export default memo(ListSkeleton)
