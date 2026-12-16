import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonTable from '@/components/ui/skeletons/skeleton-table'
import { memo } from 'react'

/** Admin list page while it loads: title, filter, table, pagination. */
function AdminDataTableSkeleton() {
  return (
    <LoadingRegion>
      <SkeletonTable rows={10} columns={2} selectable />
    </LoadingRegion>
  )
}

export default memo(AdminDataTableSkeleton)
