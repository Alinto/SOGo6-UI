'use client'

import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { memo, useMemo } from 'react'
import { useCalendarLabelDisplayName } from '../../hooks/use-calendar-label-display-name'
import {
  MAX_EVENT_LABELS,
  resolveEventLabels,
} from '../../utils/calendar-labels'
import { useCalendarPreferenceLabels } from './calendar-labels-context'

/** Keeps the labels apart from what is read before them. */
const SPOKEN_PAUSE = ', '

type EventLabelBarsProps = {
  categories?: string[]
  className?: string
}

/**
 * Labels of an event as thin vertical bars, at the right of the event, in the
 * color of each label (grey when unknown). At most MAX_EVENT_LABELS are
 * drawn, then a `+N` count. The label names are given as tooltip and to
 * screen readers.
 */
function EventLabelBars({ categories, className }: EventLabelBarsProps) {
  const t = useTranslations('CALENDARS')
  const preferenceLabels = useCalendarPreferenceLabels()
  const displayName = useCalendarLabelDisplayName()
  const labels = useMemo(
    () => resolveEventLabels(categories, preferenceLabels),
    [categories, preferenceLabels]
  )

  if (labels.length === 0) return null

  const names = labels.map((label) => displayName(label)).join(', ')
  const shown = labels.slice(0, MAX_EVENT_LABELS)
  const hiddenCount = labels.length - shown.length

  return (
    <>
      <span className="sr-only">{SPOKEN_PAUSE}</span>
      <span
        className={cn(
          'sogo-event-label-bars flex shrink-0 items-stretch gap-0.5 self-stretch',
          className
        )}
        role="img"
        aria-label={t('eventLabels.list.string', { labels: names })}
        title={names}
        data-testid="event-label-bars"
      >
        {shown.map((label) => (
          <span
            key={label.name}
            aria-hidden="true"
            className="my-0.5 min-h-3 w-1 rounded-full"
            style={{ backgroundColor: label.color }}
          />
        ))}
        {hiddenCount > 0 && (
          <span
            aria-hidden="true"
            className="ml-0.5 self-center text-[10px] leading-none"
          >
            {t('eventLabels.more.string', { count: hiddenCount })}
          </span>
        )}
      </span>
    </>
  )
}

export default memo(EventLabelBars)
