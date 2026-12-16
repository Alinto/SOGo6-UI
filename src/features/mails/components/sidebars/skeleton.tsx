import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonSidebarGroup from '@/components/ui/skeletons/skeleton-sidebar'
import { memo } from 'react'

/** Mail sidebar while the folder tree loads: compose button, folders. */
function SidebarSkeleton() {
  return (
    <LoadingRegion>
      <SkeletonSidebarGroup action rows={0} className="pb-0" />
      <SkeletonSidebarGroup rows={6} />
      <SkeletonSidebarGroup rows={3} />
    </LoadingRegion>
  )
}

export default memo(SidebarSkeleton)
