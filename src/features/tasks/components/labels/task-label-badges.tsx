'use client'

import LabelBadges from '@/components/labels/label-badges'
import { resolveLabels } from '@/components/labels/label-utils'
import { useCalendarPreferenceLabels } from '@/features/calendars/components/labels/calendar-labels-context'
import { useCalendarLabelDisplayName } from '@/features/calendars/hooks/use-calendar-label-display-name'
import { useTranslations } from 'next-intl'
import { memo, useMemo } from 'react'

type TaskLabelBadgesProps = {
  /** Labels stored in the task (CATEGORIES). */
  categories: string[] | undefined
  /** Most badges shown; the rest are counted (`+N`). All when absent. */
  max?: number
  className?: string
}

/**
 * Labels of a task as badges with their calendar label color, built-in ones
 * translated; a label the preferences do not define is grey. The labels come
 * from the `CalendarLabelsProvider` of the view.
 */
function TaskLabelBadges({ categories, max, className }: TaskLabelBadgesProps) {
  const t = useTranslations('TASKS')
  const preferenceLabels = useCalendarPreferenceLabels()
  const displayName = useCalendarLabelDisplayName()
  const labels = useMemo(
    () => resolveLabels(categories, preferenceLabels),
    [categories, preferenceLabels]
  )

  if (labels.length === 0) return null
  const shown = max === undefined ? labels : labels.slice(0, max)
  const hidden = labels.length - shown.length

  return (
    <span className="inline-flex min-w-0 items-center gap-1">
      <LabelBadges
        labels={shown}
        displayName={displayName}
        unknownTitle={(label) => t('labels.unknown.string', { label })}
        className={className}
      />
      {hidden > 0 && <span>{t('labels.more.string', { count: hidden })}</span>}
    </span>
  )
}

export default memo(TaskLabelBadges)
