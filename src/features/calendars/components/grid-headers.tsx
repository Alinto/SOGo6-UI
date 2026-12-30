'use client'

import type { CalendarColumn } from '@/features/calendars/utils/calendar-columns'
import { cn } from '@/lib/utils'
import { isToday } from 'date-fns'
import { Lock } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef, type MouseEvent } from 'react'
import type { ResourceHeaderProps } from 'react-big-calendar'

/** A press on a header must not start a slot selection in the grid. */
const stopSelection = (event: MouseEvent) => event.stopPropagation()

/**
 * Day header of the week grid: weekday over the day number. The library
 * wraps it in a button that opens the day.
 */
export function WeekDayHeader({ date }: { date: Date }) {
  const locale = useLocale()
  const today = isToday(date)
  const ref = useRef<HTMLSpanElement>(null)

  // The button is not ours: `aria-current` can only be set from here.
  useEffect(() => {
    const button = ref.current?.closest('button')
    if (!button || !today) return
    button.setAttribute('aria-current', 'date')
    return () => button.removeAttribute('aria-current')
  }, [today])

  return (
    <span
      ref={ref}
      className="sogo-week-day-header flex flex-col items-center gap-0.5 py-1.5"
      onMouseDown={stopSelection}
    >
      <span className="sr-only">
        {new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date)}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'text-xs font-medium',
          today ? 'text-foreground' : 'text-muted-foreground'
        )}
      >
        {new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date)}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'flex size-8 items-center justify-center rounded-full text-lg font-semibold tabular-nums transition-colors',
          today ? 'bg-primary text-primary-foreground' : 'group-hover:bg-accent'
        )}
      >
        {date.getDate()}
      </span>
    </span>
  )
}

/** Weekday name over a month column. */
export function MonthWeekdayHeader({ date }: { date: Date }) {
  const locale = useLocale()
  return (
    <span className="text-muted-foreground block py-1.5 text-xs font-medium">
      <span aria-hidden="true">
        {new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date)}
      </span>
      <span className="sr-only">
        {new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date)}
      </span>
    </span>
  )
}

interface MonthDateHeaderProps {
  date: Date
  label: string
  onDrillDown?: (event: MouseEvent) => void
}

/** Day number of a month cell: opens the day. */
export function MonthDateHeader({
  date,
  label,
  onDrillDown,
}: MonthDateHeaderProps) {
  const locale = useLocale()
  const t = useTranslations('CALENDARS')
  const day = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date)

  return (
    <button
      type="button"
      className={cn(
        'sogo-month-date-header focus-visible:ring-ring inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none',
        isToday(date)
          ? 'bg-primary text-primary-foreground font-semibold'
          : 'hover:bg-accent'
      )}
      aria-label={t('grid.openDay.string', { day })}
      aria-current={isToday(date) ? 'date' : undefined}
      onMouseDown={stopSelection}
      onClick={onDrillDown}
    >
      {label}
    </button>
  )
}

/** Column header of the day-by-calendar view: calendar color and name. */
export function CalendarColumnHeader({
  label,
  resource,
}: ResourceHeaderProps<CalendarColumn>) {
  const t = useTranslations('CALENDARS')
  const readOnlyLabel = t('sidebar.readOnlyCalendar.string')

  return (
    <div
      className="sogo-calendar-column-header flex min-w-0 items-center justify-center gap-1.5 px-1"
      title={
        resource.readOnly
          ? `${resource.title} (${readOnlyLabel})`
          : resource.title
      }
    >
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: resource.color }}
      />
      <span className="truncate">{label}</span>
      {resource.readOnly && (
        <Lock
          className="text-muted-foreground size-3 shrink-0"
          aria-label={readOnlyLabel}
          data-testid="calendar-column-read-only"
        >
          <title>{readOnlyLabel}</title>
        </Lock>
      )}
    </div>
  )
}
