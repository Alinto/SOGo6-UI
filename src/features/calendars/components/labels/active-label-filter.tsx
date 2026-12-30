'use client'

import { Button } from '@/components/ui/button'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { cn } from '@/lib/utils'
import { ListFilter, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo } from 'react'
import { useCalendarLabelDisplayName } from '../../hooks/use-calendar-label-display-name'
import { useCalendarLabelOptions } from '../../hooks/use-calendar-label-options'
import { clearLabelFilter } from '../../store/calendar-ui-slice'
import { resolveEventLabels } from '../../utils/calendar-labels'

/**
 * Reminder over the calendar that a label filter hides events: the filter
 * itself sits far down the sidebar, so an empty grid would look like a loss.
 */
function ActiveLabelFilter({ className }: { className?: string }) {
  const t = useTranslations('CALENDARS')
  const dispatch = useAppDispatch()
  const displayName = useCalendarLabelDisplayName()
  const { labels } = useCalendarLabelOptions()
  const labelFilter = useAppSelector((state) => state.calendarUi.labelFilter)

  if (labelFilter.length === 0) return null

  return (
    <div
      role="status"
      className={cn('bg-muted/50 flex items-center gap-3 text-sm', className)}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-muted-foreground flex items-center gap-2">
          <ListFilter aria-hidden="true" className="size-4 shrink-0" />
          {t('labelFilter.active.string')}
        </span>
        <ul className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          {resolveEventLabels(labelFilter, labels).map((label) => (
            <li
              key={label.name}
              className="flex min-w-0 items-center gap-1.5 font-medium"
            >
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: label.color }}
              />
              <span className="truncate">{displayName(label)}</span>
            </li>
          ))}
        </ul>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="shrink-0"
        onClick={() => dispatch(clearLabelFilter())}
      >
        <X aria-hidden="true" className="size-4" />
        {t('labelFilter.clear.string')}
      </Button>
    </div>
  )
}

export default memo(ActiveLabelFilter)
