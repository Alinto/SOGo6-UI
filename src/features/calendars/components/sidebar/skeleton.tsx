import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonSidebarGroup from '@/components/ui/skeletons/skeleton-sidebar'
import { useTranslations } from 'next-intl'
import { memo } from 'react'

/** Calendar sidebar while the calendars load: the known groups, no actions. */
function SidebarSkeleton() {
  const t = useTranslations('CALENDARS')
  return (
    <LoadingRegion>
      <SkeletonSidebarGroup label={t('sidebar.personals.string')} rows={2} />
      <SkeletonSidebarGroup label={t('sidebar.shared.string')} rows={1} />
      <SkeletonSidebarGroup
        label={t('sidebar.subscriptions.string')}
        rows={1}
      />
    </LoadingRegion>
  )
}

export default memo(SidebarSkeleton)
