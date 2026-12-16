import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
} from '@/components/ui/sidebar'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import React, { memo } from 'react'
import { primaryWidth } from './widths'

export interface SkeletonSidebarGroupProps {
  /**
   * Translated group label, shown as is: the structure of the sidebar is
   * known before its entries load. Leave it out for an unlabeled group.
   */
  label?: React.ReactNode
  /** Number of entries. 0 with `action` renders only the action button. */
  rows?: number
  /** Full-width button at the top of the group (compose, new task). */
  action?: boolean
  className?: string
}

/**
 * Placeholder of a sidebar group: entries shaped like `SidebarMenuButton`
 * (icon + name). No add/actions buttons: nothing in a skeleton is clickable.
 */
function SkeletonSidebarGroup({
  label,
  rows = 3,
  action = false,
  className,
}: SkeletonSidebarGroupProps) {
  return (
    <SidebarGroup data-slot="skeleton-sidebar-group" className={className}>
      {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarGroupContent className="space-y-1">
        {action && (
          <Skeleton className={cn('h-9 w-full', rows > 0 && 'mb-3')} />
        )}
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex h-8 items-center gap-2 px-2">
            <Skeleton className="size-4 shrink-0" />
            <Skeleton className={cn('h-4', primaryWidth(i))} />
          </div>
        ))}
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

export default memo(SkeletonSidebarGroup)
