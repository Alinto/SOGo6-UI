import { Skeleton } from '@/components/ui/skeleton'
import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonForm from '@/components/ui/skeletons/skeleton-form'
import { memo } from 'react'

/** Admin settings form while it loads: title, then sections of fields. */
function AdminFormPageSkeleton() {
  return (
    <LoadingRegion className="h-full">
      <Skeleton className="mb-6 h-7 w-48" />
      <SkeletonForm layout="fields" sections={[4, 3]} className="max-w-3xl" />
    </LoadingRegion>
  )
}

export default memo(AdminFormPageSkeleton)
