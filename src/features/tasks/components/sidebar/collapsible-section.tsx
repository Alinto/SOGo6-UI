'use client'

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { SidebarGroupContent, SidebarGroupLabel } from '@/components/ui/sidebar'
import { ChevronDown } from 'lucide-react'
import { memo, useState, type ReactNode } from 'react'

type CollapsibleSectionProps = {
  title: string
  children: ReactNode
  className?: string
}

/** A sidebar section whose title folds it away, open by default. */
function CollapsibleSection({
  title,
  children,
  className,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(true)

  return (
    <Collapsible open={open} onOpenChange={setOpen} className={className}>
      <SidebarGroupLabel asChild>
        <CollapsibleTrigger className="hover:text-sidebar-foreground group/section w-full justify-between">
          {title}
          <ChevronDown
            className="h-4 w-4 transition-transform group-data-[state=closed]/section:-rotate-90"
            aria-hidden
          />
        </CollapsibleTrigger>
      </SidebarGroupLabel>
      <CollapsibleContent>
        <SidebarGroupContent>{children}</SidebarGroupContent>
      </CollapsibleContent>
    </Collapsible>
  )
}

export default memo(CollapsibleSection)
