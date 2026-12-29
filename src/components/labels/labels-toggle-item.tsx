'use client'

import { SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { ChevronDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo } from 'react'

type LabelsToggleItemProps = {
  isExpanded: boolean
  /** Labels shown by unfolding the list. */
  hiddenCount: number
  onToggle: () => void
  className?: string
}

/** Last row of a long label list in a sidebar: shows the other labels. */
function LabelsToggleItem({
  isExpanded,
  hiddenCount,
  onToggle,
  className,
}: LabelsToggleItemProps) {
  const t = useTranslations('COMMONS')

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className={cn('text-sidebar-foreground/70', className)}
        aria-expanded={isExpanded}
        onClick={onToggle}
      >
        <ChevronDown
          aria-hidden
          className={cn('transition-transform', isExpanded && 'rotate-180')}
        />
        <span className="truncate">
          {isExpanded
            ? t('sidebar.labels.show_less.string')
            : t('sidebar.labels.show_more.string', { count: hiddenCount })}
        </span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

export default memo(LabelsToggleItem)
