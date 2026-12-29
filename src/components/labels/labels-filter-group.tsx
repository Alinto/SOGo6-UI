'use client'

import {
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { Link } from '@/lib/i18n/navigation'
import { Settings2, X } from 'lucide-react'
import { memo, useId } from 'react'
import { labelColor, type PreferenceLabel } from './label-utils'
import LabelsToggleItem from './labels-toggle-item'
import { useCollapsedLabels } from './use-collapsed-labels'

export type LabelsFilterTexts = {
  title: string
  /** Action clearing the checked labels. */
  clear: string
  /** Link to the label settings, shown when no label is checked. */
  manage: string
}

type LabelsFilterGroupProps = {
  /** Labels of the user preferences. */
  labels: PreferenceLabel[]
  /** Checked label names. */
  selected: string[]
  onToggle: (name: string) => void
  onClear: () => void
  /** Shown name of a label (built-in labels translated). */
  displayName: (label: Pick<PreferenceLabel, 'name'>) => string
  texts: LabelsFilterTexts
  /** Settings page of the labels. */
  manageHref: string
  /** Test id of the color dots. */
  dotTestId?: string
}

/**
 * Sidebar section filtering a list by label: the user's labels, several can
 * be checked (an item having any of them is shown). A long list is folded.
 * Hidden when the user has no label and in the icon rail.
 */
function LabelsFilterGroup({
  labels,
  selected,
  onToggle,
  onClear,
  displayName,
  texts,
  manageHref,
  dotTestId,
}: LabelsFilterGroupProps) {
  const titleId = useId()
  const active = new Set(selected.map((name) => name.toLowerCase()))
  const isChecked = (label: PreferenceLabel) =>
    active.has(label.name.toLowerCase())
  const { visibleLabels, hiddenCount, isExpanded, canFold, toggleExpanded } =
    useCollapsedLabels(labels, isChecked)

  if (labels.length === 0) return null

  return (
    <SidebarGroup
      className="pb-4 group-data-[collapsible=icon]:hidden"
      aria-labelledby={titleId}
    >
      <SidebarGroupLabel id={titleId}>{texts.title}</SidebarGroupLabel>
      {selected.length > 0 ? (
        <SidebarGroupAction
          title={texts.clear}
          aria-label={texts.clear}
          onClick={onClear}
        >
          <X aria-hidden />
        </SidebarGroupAction>
      ) : (
        <SidebarGroupAction asChild title={texts.manage}>
          <Link href={manageHref} aria-label={texts.manage}>
            <Settings2 aria-hidden />
          </Link>
        </SidebarGroupAction>
      )}
      <SidebarMenu>
        {visibleLabels.map((label) => {
          const name = displayName(label)
          const isActive = isChecked(label)
          return (
            <SidebarMenuItem key={label.name}>
              <SidebarMenuButton
                className="h-8"
                isActive={isActive}
                aria-pressed={isActive}
                title={name}
                onClick={() => onToggle(label.name)}
              >
                <span
                  aria-hidden
                  data-testid={dotTestId}
                  className="ml-1 size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: labelColor(label) }}
                />
                <span className="ml-1 truncate">{name}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
        {canFold && (
          <LabelsToggleItem
            className="h-8"
            isExpanded={isExpanded}
            hiddenCount={hiddenCount}
            onToggle={toggleExpanded}
          />
        )}
      </SidebarMenu>
    </SidebarGroup>
  )
}

export default memo(LabelsFilterGroup)
