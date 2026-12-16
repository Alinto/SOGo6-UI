'use client'

import { Skeleton } from '@/components/ui/skeleton'
import LoadingRegion from '@/components/ui/skeletons/loading-region'
import { memo } from 'react'

const ACTIONS = 7
const HEADER_ACTIONS = 3

/** Placeholder of an open mail: toolbar, subject, header card, body. */
function MailDetailSkeleton() {
  return (
    <LoadingRegion className="h-full overflow-y-auto">
      {/* Toolbar */}
      <div className="mb-6 flex flex-wrap items-center gap-2 px-2 pt-4 sm:px-6">
        {Array.from({ length: ACTIONS }, (_, i) => (
          <Skeleton key={i} className="h-8 w-8 rounded-full" />
        ))}
        <div className="ml-auto flex items-center gap-2">
          <Skeleton className="h-8 w-10" />
          <Skeleton className="h-8 w-10" />
        </div>
      </div>

      {/* Subject */}
      <Skeleton className="mb-5 ml-2 h-7 w-1/3 sm:ml-6" />

      {/* Header: sender, recipients, date and actions */}
      <div className="bg-muted/50 mb-6 flex w-full flex-col rounded-lg px-2 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex flex-row items-start gap-4">
          <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
          <div className="flex flex-col justify-center gap-2">
            <div className="flex items-center gap-4">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-4 w-48" />
            </div>
            <div className="flex items-center gap-4">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-row items-center gap-4 sm:mt-0">
          <Skeleton className="h-4 w-24" />
          {Array.from({ length: HEADER_ACTIONS }, (_, i) => (
            <Skeleton key={i} className="h-9 w-10" />
          ))}
        </div>
      </div>

      {/* Body: a few paragraphs of text */}
      <div className="w-full space-y-3 px-2 sm:px-8">
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-2/3" />
        <div className="h-4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </LoadingRegion>
  )
}

export default memo(MailDetailSkeleton)
