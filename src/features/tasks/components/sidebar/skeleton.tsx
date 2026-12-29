import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonSidebarGroup from '@/components/ui/skeletons/skeleton-sidebar'
import { useTranslations } from 'next-intl'
import { memo } from 'react'

/**
 * Tasks sidebar while it loads: new task button, smart views, then the
 * calendar sections as in the calendar view sidebar.
 */
function TasksSidebarSkeleton() {
  const t = useTranslations('TASKS')
  const tc = useTranslations('CALENDARS')

  return (
    <LoadingRegion>
      <SkeletonSidebarGroup action rows={0} className="pb-0" />
      <SkeletonSidebarGroup
        label={t('sidebar.smart_views.title.string')}
        rows={5}
      />
      <SkeletonSidebarGroup label={tc('sidebar.personals.string')} rows={2} />
      <SkeletonSidebarGroup label={tc('sidebar.shared.string')} rows={1} />
    </LoadingRegion>
  )
}

export default memo(TasksSidebarSkeleton)
