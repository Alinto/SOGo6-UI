'use client'

import { useTranslations } from 'next-intl'
import { memo, useMemo } from 'react'
import {
  MAX_EVENT_LABELS,
  resolveEventLabels,
} from '../../utils/calendar-labels'
import { useCalendarPreferenceLabels } from './calendar-labels-context'
import EventLabelBadges from './event-label-badges'

/** Labels of a listed event, by name: a row has room for more than their color. */
function EventRowLabels({ categories }: { categories?: string[] }) {
  const t = useTranslations('CALENDARS')
  const preferenceLabels = useCalendarPreferenceLabels()
  const labels = useMemo(
    () => resolveEventLabels(categories, preferenceLabels),
    [categories, preferenceLabels]
  )
  if (labels.length === 0) return null
  const hiddenCount = labels.length - MAX_EVENT_LABELS

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1 text-xs">
      <EventLabelBadges labels={labels.slice(0, MAX_EVENT_LABELS)} />
      {hiddenCount > 0 && (
        <span className="text-muted-foreground">
          {t('eventLabels.more.string', { count: hiddenCount })}
        </span>
      )}
    </div>
  )
}

export default memo(EventRowLabels)
