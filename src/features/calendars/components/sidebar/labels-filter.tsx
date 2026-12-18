'use client'

import {
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { settingsSectionHref } from '@/features/user-settings/settings-groups'
import { Link } from '@/lib/i18n/navigation'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { Settings2, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo } from 'react'
import { useCalendarLabelDisplayName } from '../../hooks/use-calendar-label-display-name'
import { useCalendarLabelOptions } from '../../hooks/use-calendar-label-options'
import {
  clearLabelFilter,
  toggleLabelFilter,
} from '../../store/calendar-ui-slice'
import { calendarLabelColor } from '../../utils/calendar-labels'

/**
 * Label filter of the calendar view: the user's labels (preferences).
 * Checking labels shows only the events having at least one
 * of them, in the displayed calendars; the filter is kept for the session.
 */
function LabelsFilter() {
  const t = useTranslations('CALENDARS')
  const dispatch = useAppDispatch()
  const displayName = useCalendarLabelDisplayName()
  const { labels } = useCalendarLabelOptions()
  const labelFilter: string[] = useAppSelector(
    (state) => state.calendarUi.labelFilter
  )
  const active = new Set(labelFilter.map((name) => name.toLowerCase()))

  if (labels.length === 0) return null

  const manageLabel = t('sidebar.labels.manage.string')
  const clearLabel = t('sidebar.labels.clear.string')

  return (
    <SidebarGroup
      className="pb-4 group-data-[collapsible=icon]:hidden"
      aria-labelledby="calendar-labels-filter-title"
    >
      <SidebarGroupLabel id="calendar-labels-filter-title">
        {t('sidebar.labels.title.string')}
      </SidebarGroupLabel>
      {labelFilter.length > 0 ? (
        <SidebarGroupAction
          title={clearLabel}
          aria-label={clearLabel}
          onClick={() => dispatch(clearLabelFilter())}
        >
          <X aria-hidden />
        </SidebarGroupAction>
      ) : (
        <SidebarGroupAction asChild title={manageLabel}>
          <Link
            href={settingsSectionHref('calendars', 'labels')}
            aria-label={manageLabel}
          >
            <Settings2 aria-hidden />
          </Link>
        </SidebarGroupAction>
      )}
      <SidebarMenu>
        {labels.map((label) => {
          const name = displayName(label)
          const isActive = active.has(label.name.toLowerCase())
          return (
            <SidebarMenuItem key={label.name}>
              <SidebarMenuButton
                className="h-8"
                isActive={isActive}
                aria-pressed={isActive}
                title={name}
                onClick={() => dispatch(toggleLabelFilter(label.name))}
              >
                <span
                  aria-hidden
                  data-testid="calendar-label-filter-dot"
                  className="ml-1 size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: calendarLabelColor(label) }}
                />
                <span className="ml-1 truncate">{name}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}

export default memo(LabelsFilter)
