import { Skeleton } from '@/components/ui/skeleton'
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
    <div className="space-y-8" aria-hidden="true" data-settings-skeleton="">
      {sections.map((rows, sectionIndex) => (
        <div key={sectionIndex} className="space-y-3">
          <Skeleton className="h-5 w-32" />
          <div className="divide-y rounded-xl border">
            {Array.from({ length: rows }, (_, rowIndex) => (
              <div
                key={rowIndex}
                className="flex items-center justify-between gap-8 px-4 py-4 sm:px-5"
              >
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/5" />
                  <Skeleton className="h-3 w-3/5" />
                </div>
                <Skeleton className="h-5 w-9 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default memo(SettingsSectionsSkeleton)
