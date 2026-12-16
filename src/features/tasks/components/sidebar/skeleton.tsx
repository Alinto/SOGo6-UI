import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonSidebarGroup from '@/components/ui/skeletons/skeleton-sidebar'
import { useTranslations } from 'next-intl'
import { memo } from 'react'

/** Tasks sidebar while it loads: new task button, smart views, calendars. */
function TasksSidebarSkeleton() {
  const t = useTranslations('TASKS')

  return (
    <LoadingRegion>
      <SkeletonSidebarGroup action rows={0} className="pb-0" />
      <SkeletonSidebarGroup
        label={t('sidebar.smart_views.title.string')}
        rows={5}
      />
      <SkeletonSidebarGroup
        label={t('sidebar.calendars.title.string')}
        rows={2}
      />
    </LoadingRegion>
  )
}

export default memo(TasksSidebarSkeleton)
