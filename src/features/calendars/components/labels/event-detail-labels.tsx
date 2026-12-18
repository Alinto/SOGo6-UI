'use client'

import { memo, useMemo } from 'react'
import { useCalendarLabelOptions } from '../../hooks/use-calendar-label-options'
import { resolveEventLabels } from '../../utils/calendar-labels'
import EventLabelBadges from './event-label-badges'

/** Labels of an event in its detail view: colored badges, built-in ones translated. */
function EventDetailLabels({ categories }: { categories: string[] }) {
  const { labels: preferenceLabels } = useCalendarLabelOptions()
  const labels = useMemo(
    () => resolveEventLabels(categories, preferenceLabels),
    [categories, preferenceLabels]
  )
  return <EventLabelBadges labels={labels} className="gap-2" />
}

export default memo(EventDetailLabels)
