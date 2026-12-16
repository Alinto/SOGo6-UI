import { Skeleton } from '@/components/ui/skeleton'
import { memo } from 'react'

/** Placeholder of a single text input. */
function InputSkeleton() {
  return <Skeleton className="h-9 w-full" />
}

export default memo(InputSkeleton)
