import SkeletonList from '@/components/ui/skeletons/skeleton-list'
import { memo } from 'react'

const ROWS = 16

/**
 * Rows of the mail list (checkbox, avatar, sender, subject, date). The list
 * toolbar is rendered by the layout above, so it is not drawn here.
 */
function MailListSkeleton() {
  return (
    <SkeletonList
      rows={ROWS}
      checkbox
      text="inline"
      meta
      divided
      className="min-h-0 flex-1 overflow-hidden"
      rowClassName="px-6"
    />
  )
}

export default memo(MailListSkeleton)
