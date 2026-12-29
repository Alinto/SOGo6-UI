'use client'

import LabelsFilterGroup from '@/components/labels/labels-filter-group'
import { settingsSectionHref } from '@/features/user-settings/settings-groups'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { useTranslations } from 'next-intl'
import { memo } from 'react'
import { useCalendarLabelDisplayName } from '../../hooks/use-calendar-label-display-name'
import { useCalendarLabelOptions } from '../../hooks/use-calendar-label-options'
import {
  clearLabelFilter,
  toggleLabelFilter,
} from '../../store/calendar-ui-slice'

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

  return (
    <LabelsFilterGroup
      labels={labels}
      selected={labelFilter}
      onToggle={(name) => dispatch(toggleLabelFilter(name))}
      onClear={() => dispatch(clearLabelFilter())}
      displayName={displayName}
      texts={{
        title: t('sidebar.labels.title.string'),
        clear: t('sidebar.labels.clear.string'),
        manage: t('sidebar.labels.manage.string'),
      }}
      manageHref={settingsSectionHref('calendars', 'labels')}
      dotTestId="calendar-label-filter-dot"
    />
  )
}

export default memo(LabelsFilter)
