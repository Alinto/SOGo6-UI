import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonForm from '@/components/ui/skeletons/skeleton-form'
import { memo } from 'react'

interface SettingsSectionsSkeletonProps {
  /** Number of rows of each section, e.g. [3, 2] for two sections. */
  sections?: number[]
}

/** Loading state shaped like SettingsSection cards, so nothing jumps on load. */
function SettingsSectionsSkeleton({
  sections = [3, 2],
}: SettingsSectionsSkeletonProps) {
  return (
    <LoadingRegion data-settings-skeleton="">
      <SkeletonForm sections={sections} />
    </LoadingRegion>
  )
}

export default memo(SettingsSectionsSkeleton)
