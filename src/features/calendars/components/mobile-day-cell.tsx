'use client'

import { cn } from '@/lib/utils'
import { isSameDay, isToday } from 'date-fns'
import { useLocale, useTranslations } from 'next-intl'
import { memo } from 'react'

interface MobileDayCellProps {
  day: Date
  selectedDate: Date
  /** Colors of the events of the day, one per event. */
  colors: string[]
  outside?: boolean
  onSelect: (day: Date) => void
}

const MAX_DOTS = 3

/** Day of the mobile week strip and month grid: number and event dots. */
function MobileDayCell({
  day,
  selectedDate,
  colors,
  outside = false,
  onSelect,
}: MobileDayCellProps) {
  const locale = useLocale()
  const t = useTranslations('CALENDARS.mobile')
  const selected = isSameDay(day, selectedDate)
  const today = isToday(day)
  const dayLabel = new Intl.DateTimeFormat(locale, {
    dateStyle: 'full',
  }).format(day)
  const dots = Array.from(new Set(colors)).slice(0, MAX_DOTS)

  return (
    <button
      type="button"
      onClick={() => onSelect(day)}
      aria-pressed={selected}
      aria-current={today ? 'date' : undefined}
      aria-label={
        colors.length > 0
          ? `${dayLabel}, ${t('weekView.eventsCount.string', { count: colors.length })}`
          : dayLabel
      }
      className="focus-visible:ring-ring flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg focus-visible:ring-2 focus-visible:outline-none"
    >
      <span
        className={cn(
          'flex size-8 items-center justify-center rounded-full text-sm tabular-nums',
          outside && 'text-muted-foreground',
          today &&
            !selected &&
            'text-foreground ring-primary font-semibold ring-1',
          selected && 'bg-primary text-primary-foreground font-semibold'
        )}
      >
        {day.getDate()}
      </span>
      <span aria-hidden="true" className="flex h-1.5 items-center gap-0.5">
        {dots.map((color) => (
          <span
            key={color}
            data-testid="day-event-dot"
            className="size-1.5 rounded-full"
            style={{ backgroundColor: color }}
          />
        ))}
      </span>
    </button>
  )
}

export default memo(MobileDayCell)
