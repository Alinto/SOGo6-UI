'use client'

import { SidebarGroupLabel } from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { memo, type ReactNode } from 'react'

/** Classes of the small icon buttons next to a section title. */
export const SECTION_ACTION_CLASS =
  'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-foreground/10 focus-visible:ring-sidebar-foreground data-[state=open]:bg-sidebar-foreground/10 flex size-7 cursor-pointer items-center justify-center rounded-md outline-none focus-visible:ring-2 [&_svg]:size-4'

interface SidebarSectionHeaderProps {
  /** Id of the title, for the section's aria-labelledby. */
  id: string
  title: string
  /** Icon buttons shown on the right of the title. */
  actions?: ReactNode
  className?: string
}

/** Title of a mail sidebar section (Folders, Labels) with its actions. */
function SidebarSectionHeader({
  id,
  title,
  actions,
  className,
}: SidebarSectionHeaderProps) {
  return (
    <div className={cn('flex items-center justify-between pr-1', className)}>
      <SidebarGroupLabel
        asChild
        id={id}
        className="text-sidebar-foreground/90 text-xs font-semibold tracking-wide uppercase"
      >
        <h2>{title}</h2>
      </SidebarGroupLabel>
      {actions && <div className="flex items-center gap-0.5">{actions}</div>}
    </div>
  )
}

export default memo(SidebarSectionHeader)
