'use client'

import LabelsFilterGroup from '@/components/labels/labels-filter-group'
import { useCalendarLabelDisplayName } from '@/features/calendars/hooks/use-calendar-label-display-name'
import { useCalendarLabelOptions } from '@/features/calendars/hooks/use-calendar-label-options'
import { settingsSectionHref } from '@/features/user-settings/settings-groups'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { useTranslations } from 'next-intl'
import { memo, useEffect } from 'react'
import {
  clearLabelFilter,
  retainLabelFilter,
  selectTasksUi,
  toggleLabelFilter,
} from '../../store/tasks-ui-slice'

/**
 * Label filter of the task list: the user's calendar labels (preferences),
 * shared with the events. Checking labels shows only the tasks having at
 * least one of them; the filter is kept for the session. A label removed
 * from the preferences is dropped from the filter, as it could no longer be
 * unchecked.
 */
function TaskLabelsFilter() {
  const t = useTranslations('TASKS')
  const dispatch = useAppDispatch()
  const displayName = useCalendarLabelDisplayName()
  const { labels, isLoaded } = useCalendarLabelOptions()
  const { labelFilter } = useAppSelector(selectTasksUi)

  useEffect(() => {
    if (!isLoaded) return
    dispatch(retainLabelFilter(labels.map((label) => label.name)))
  }, [dispatch, isLoaded, labels])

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
      dotTestId="task-label-filter-dot"
    />
  )
}

export default memo(TaskLabelsFilter)
