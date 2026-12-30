'use client'

import { Button } from '@/components/ui/button'
import { TimezoneSelect } from '@/components/ui/dates/timezones'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import Spinner from '@/components/ui/spinner'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { CALENDAR_PERIOD_ID } from '@/features/calendars/calendar-constants'
import {
  DAY_BY_CALENDAR_VIEW,
  isSingleDayView,
  type CalendarViewMode,
} from '@/features/calendars/utils/calendar-view-mode'
import { useIsMobile, useMediaQuery } from '@/hooks/useMediaQuery'
import { announce } from '@/lib/a11y/announcer'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { cn } from '@/lib/utils'
import { addDays, isSameMonth, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef } from 'react'
import { Views } from 'react-big-calendar'

import { CalendarDayDatePicker } from './calendar-day-date-picker'
import ShortcutsHelp from './shortcuts-help'

const SCHEDULE_DAYS = 30
/** Room for the five views side by side next to the title. */
const WIDE_TOOLBAR_QUERY = '(min-width: 1280px)'

export interface CalendarToolbarProps {
  view: CalendarViewMode
  date: Date
  onViewChange: (view: CalendarViewMode) => void
  onNavigatePrevious: () => void
  onNavigateToday: () => void
  onNavigateNext: () => void
  onNavigateDate: (date: Date) => void
  timezone: string
  onTimezoneChange: (timezone: string) => void
  shortcutsEnabled: boolean
  onShortcutsEnabledChange: (enabled: boolean) => void
  /** Events of the shown range are being fetched. */
  isLoading?: boolean
  className?: string
}

/** Short offset of a timezone at a date: `GMT+1`. */
function shortOffset(timeZone: string, date: Date): string {
  try {
    return (
      new Intl.DateTimeFormat('en', { timeZone, timeZoneName: 'shortOffset' })
        .formatToParts(date)
        .find((part) => part.type === 'timeZoneName')?.value ?? timeZone
    )
  } catch {
    return timeZone
  }
}

/** Period shown, e.g. `December 2026` or `Tue, Dec 22, 2026`. */
function periodLabel(
  view: CalendarViewMode,
  date: Date,
  locale: string,
  compact: boolean
): string {
  const month = compact ? 'short' : 'long'
  if (isSingleDayView(view)) {
    return new Intl.DateTimeFormat(
      locale,
      compact
        ? { day: 'numeric', month }
        : {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }
    ).format(date)
  }
  if (view === Views.AGENDA) {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      ...(compact ? {} : { year: 'numeric' }),
    }).formatRange(date, addDays(date, SCHEDULE_DAYS))
  }
  const format = new Intl.DateTimeFormat(locale, { month, year: 'numeric' })
  if (view !== Views.WEEK) return format.format(date)

  // Same week start as the grid: the locale's (Sunday in en, Monday in fr).
  const weekStart = startOfWeek(date, { locale: getDateFnsLocale(locale) })
  const weekEnd = addDays(weekStart, 6)
  if (isSameMonth(weekStart, weekEnd)) return format.format(weekStart)
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    ...(compact ? {} : { year: 'numeric' }),
  }).formatRange(weekStart, weekEnd)
}

/**
 * The same period for screen readers, in full: the shown title only names the
 * month of a week, not the days it covers.
 */
function spokenPeriodLabel(
  view: CalendarViewMode,
  date: Date,
  locale: string
): string {
  if (isSingleDayView(view)) {
    return new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date)
  }
  const format = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  if (view === Views.AGENDA) {
    return format.formatRange(date, addDays(date, SCHEDULE_DAYS))
  }
  if (view !== Views.WEEK) return periodLabel(view, date, locale, false)
  const weekStart = startOfWeek(date, { locale: getDateFnsLocale(locale) })
  return format.formatRange(weekStart, addDays(weekStart, 6))
}

export function CalendarToolbar({
  view,
  date,
  onViewChange,
  onNavigatePrevious,
  onNavigateToday,
  onNavigateNext,
  onNavigateDate,
  timezone,
  onTimezoneChange,
  shortcutsEnabled,
  onShortcutsEnabledChange,
  isLoading = false,
  className,
}: CalendarToolbarProps) {
  const t = useTranslations('CALENDARS.toolbar')
  const locale = useLocale()
  const isMobile = useIsMobile()
  const isWide = useMediaQuery(WIDE_TOOLBAR_QUERY)

  const label = useMemo(
    () => periodLabel(view, date, locale, isMobile),
    [date, isMobile, locale, view]
  )

  // Announced rather than a live heading: some screen readers miss the change
  // while the whole grid is replaced.
  const spokenLabel = spokenPeriodLabel(view, date, locale)
  const lastSpokenLabel = useRef(spokenLabel)
  useEffect(() => {
    if (lastSpokenLabel.current === spokenLabel) return
    lastSpokenLabel.current = spokenLabel
    announce(spokenLabel)
  }, [spokenLabel])

  const views: { value: CalendarViewMode; label: string }[] = [
    { value: Views.DAY, label: t('views.day.string') },
    { value: DAY_BY_CALENDAR_VIEW, label: t('views.dayByCalendar.string') },
    { value: Views.WEEK, label: t('views.week.string') },
    { value: Views.MONTH, label: t('views.month.string') },
    { value: Views.AGENDA, label: t('views.schedule.string') },
  ]

  const [previousLabel, nextLabel] =
    view === Views.MONTH
      ? [t('previous_month.string'), t('next_month.string')]
      : view === Views.WEEK
        ? [t('previous_week.string'), t('next_week.string')]
        : view === Views.AGENDA
          ? [t('previous_period.string'), t('next_period.string')]
          : [t('previous_day.string'), t('next_day.string')]

  const navigation = (
    <div className="flex shrink-0 items-center">
      <Button
        variant="ghost"
        size="icon"
        className="size-9"
        onClick={onNavigatePrevious}
        aria-label={previousLabel}
      >
        <ChevronLeft className="size-4" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        className={cn('h-9', isMobile && 'px-2')}
        onClick={onNavigateToday}
      >
        {t('today.string')}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-9"
        onClick={onNavigateNext}
        aria-label={nextLabel}
      >
        <ChevronRight className="size-4" />
      </Button>
    </div>
  )

  // Said in full by the hidden heading below.
  const heading = (
    <div
      aria-hidden="true"
      className={cn(
        'truncate font-semibold tracking-tight first-letter:uppercase',
        isMobile ? 'text-sm' : 'text-xl leading-7!'
      )}
    >
      {label}
    </div>
  )

  const title = (
    <div className="flex min-w-0 items-center gap-2">
      {isSingleDayView(view) ? (
        <CalendarDayDatePicker
          date={date}
          onDateSelect={onNavigateDate}
          className="min-w-0"
          label={heading}
        />
      ) : (
        heading
      )}
      <span role="status" className="flex size-4 items-center">
        {isLoading && (
          <>
            <Spinner size="xs" className="text-muted-foreground" />
            <span className="sr-only">{t('loadingEvents.string')}</span>
          </>
        )}
      </span>
    </div>
  )

  return (
    <div
      className={cn(
        // Top room for the focus ring: the page clips what overflows.
        'flex items-center gap-1 border-b px-1 pt-1.5 pb-2 md:gap-3 md:px-2',
        className
      )}
    >
      <h1 className="sr-only">{t('title.string')}</h1>
      <h2 id={CALENDAR_PERIOD_ID} tabIndex={-1} className="sr-only">
        {spokenLabel}
      </h2>
      {!isMobile && navigation}
      <div className="min-w-0 flex-1">{title}</div>
      {isMobile && navigation}

      {!isMobile && (
        <TimezoneSelect
          value={timezone}
          onValueChange={onTimezoneChange}
          triggerLabel={shortOffset(timezone, date)}
          aria-label={`${t('timezone.string')} ${shortOffset(timezone, date)}, ${timezone}`}
          className="text-muted-foreground hover:text-foreground w-auto gap-1 border-transparent bg-transparent px-2 text-xs shadow-none"
        />
      )}

      {isWide ? (
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={view}
          onValueChange={(value) => {
            // Empty when the active view is pressed again: keep it.
            if (value) onViewChange(value as CalendarViewMode)
          }}
          aria-label={t('selectView.string')}
        >
          {views.map((option) => (
            <ToggleGroupItem
              key={option.value}
              value={option.value}
              className="h-9 flex-none px-3 whitespace-nowrap"
            >
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ) : (
        <Select
          value={view}
          onValueChange={(value) => onViewChange(value as CalendarViewMode)}
        >
          <SelectTrigger
            aria-label={t('selectView.string')}
            className={cn(
              'h-9 w-auto shrink-0',
              isMobile ? 'max-w-28 px-2' : 'min-w-[100px]'
            )}
          >
            <SelectValue placeholder={t('selectView.string')} />
          </SelectTrigger>
          <SelectContent>
            {views.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {!isMobile && (
        <ShortcutsHelp
          enabled={shortcutsEnabled}
          onEnabledChange={onShortcutsEnabledChange}
        />
      )}
    </div>
  )
}

export default CalendarToolbar
