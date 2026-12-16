import LoadingRegion from '@/components/ui/skeletons/loading-region'
import MailListSkeleton from '@/features/mails/components/skeletons/list-skeleton'
import React, { memo } from 'react'

/** Mail list skeleton (first fetch of a folder); the status is for screen readers only. */
const MailListLoadingSkeleton: React.FC = () => (
  <LoadingRegion className="flex-1">
    <MailListSkeleton />
  </LoadingRegion>
)

export default memo(MailListLoadingSkeleton)
