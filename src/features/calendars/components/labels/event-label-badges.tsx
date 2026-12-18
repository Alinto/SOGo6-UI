'use client'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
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

  if (labels.length === 0) return null

  return (
    <div className={cn('flex flex-wrap gap-1', className)}>
      {labels.map((label) => {
        const name = displayName(label)
        return (
          <Badge
            key={label.name}
            variant="secondary"
            className={cn('gap-1.5', !label.known && 'text-muted-foreground')}
            title={
              label.known
                ? undefined
                : t('eventLabels.unknown.string', { label: name })
            }
          >
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: label.color }}
            />
            {name}
            {renderAction?.(label, name)}
          </Badge>
        )
      })}
    </div>
  )
}

export default memo(EventLabelBadges)
