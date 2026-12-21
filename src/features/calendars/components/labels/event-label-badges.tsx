'use client'

import LabelBadges from '@/components/labels/label-badges'
import { useTranslations } from 'next-intl'
import { memo, type ReactNode } from 'react'
import { useCalendarLabelDisplayName } from '../../hooks/use-calendar-label-display-name'
import type { ResolvedCalendarLabel } from '../../utils/calendar-labels'

type EventLabelBadgesProps = {
  labels: ResolvedCalendarLabel[]
  /** Extra content per badge, e.g. a remove button. */
  renderAction?: (
    label: ResolvedCalendarLabel,
    displayName: string
  ) => ReactNode
  className?: string
}

/** Labels of an event as badges with a color dot (grey and marked when unknown). */
function EventLabelBadges({
  labels,
  renderAction,
  className,
}: EventLabelBadgesProps) {
  const t = useTranslations('CALENDARS')
  const displayName = useCalendarLabelDisplayName()

  return (
    <LabelBadges
      labels={labels}
      displayName={displayName}
      unknownTitle={(label) => t('eventLabels.unknown.string', { label })}
      renderAction={renderAction}
      className={className}
    />
  )
}

export default memo(EventLabelBadges)
