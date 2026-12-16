import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonSidebarGroup from '@/components/ui/skeletons/skeleton-sidebar'
import { useTranslations } from 'next-intl'
import { memo } from 'react'

/** Address book sidebar while the books load: the known groups, no actions. */
function SidebarSkeleton() {
  const t = useTranslations('ADDRESS_BOOKS_SIDEBAR')
  return (
    <LoadingRegion>
      <SkeletonSidebarGroup label={t('personals.string')} rows={2} />
      <SkeletonSidebarGroup label={t('subscriptions.string')} rows={1} />
      <SkeletonSidebarGroup label={t('globals.string')} rows={1} />
    </LoadingRegion>
  )
}

export default memo(SidebarSkeleton)
