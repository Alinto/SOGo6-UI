import { Card } from '@/components/ui/card'
import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonDetail from '@/components/ui/skeletons/skeleton-detail'
import { memo } from 'react'

/** Contact card while it loads: avatar, name, field sections. */
function VisualizationSkeleton() {
  return (
    <Card className="h-full w-full overflow-hidden">
      <LoadingRegion>
        <SkeletonDetail avatar icons={false} sections={[2, 2, 1]} />
      </LoadingRegion>
    </Card>
  )
}

export default memo(VisualizationSkeleton)
