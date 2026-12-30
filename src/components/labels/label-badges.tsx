'use client'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { memo, type ReactNode } from 'react'
import type { ResolvedLabel } from './label-utils'

type LabelBadgesProps = {
  labels: ResolvedLabel[]
  /** Shown name of a label (built-in labels translated). */
  displayName: (label: Pick<ResolvedLabel, 'name'>) => string
  /** Tooltip of a label no preference defines. */
  unknownTitle: (displayName: string) => string
  /** Extra content per badge, e.g. a remove button. */
  renderAction?: (label: ResolvedLabel, displayName: string) => ReactNode
  className?: string
}

/** Labels of an item as badges with a color dot (grey and marked when unknown). */
function LabelBadges({
  labels,
  displayName,
  unknownTitle,
  renderAction,
  className,
}: LabelBadgesProps) {
  if (labels.length === 0) return null

  return (
    <div className={cn('flex flex-wrap gap-1', className)}>
      {labels.map((label) => {
        const name = displayName(label)
        return (
          <Badge
            key={label.name}
            data-focus-item={label.name}
            variant="secondary"
            className={cn('gap-1.5', !label.known && 'text-muted-foreground')}
            title={label.known ? undefined : unknownTitle(name)}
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

export default memo(LabelBadges)
