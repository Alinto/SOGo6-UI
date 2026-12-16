import { cn } from '@/lib/utils'
import React from 'react'

/**
 * Placeholder block shown while content loads.
 *
 * The fill is derived from the current text color (`bg-current/10`), so the
 * same block reads well on the page, in cards and on the colored sidebar,
 * in every theme, without per-place color overrides.
 * Purely decorative: wrap a whole skeleton in `LoadingRegion` to announce
 * the loading state to screen readers.
 */
function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      className={cn(
        'relative overflow-hidden rounded-md bg-current/10',
        // Light sweeping across the block; a still block under reduced motion.
        'after:animate-shimmer after:absolute after:inset-0 after:bg-linear-to-r after:from-transparent after:via-current/10 after:to-transparent motion-reduce:after:hidden',
        className
      )}
      {...props}
    />
  )
}

Skeleton.displayName = 'Skeleton'
export { Skeleton }
