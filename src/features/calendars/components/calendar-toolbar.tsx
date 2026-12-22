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
import { CALENDAR_PERIOD_ID } from '@/features/calendars/calendar-constants'
import {
  DAY_BY_CALENDAR_VIEW,
  isSingleDayView,
  type CalendarViewMode,
} from '@/features/calendars/utils/calendar-view-mode'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { cn } from '@/lib/utils'
import { addDays, format, isSameMonth, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useMemo } from 'react'
import { Views } from 'react-big-calendar'

import { CalendarDayDatePicker } from './calendar-day-date-picker'

const SCHEDULE_DAYS = 30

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
  /** Events of the shown range are being fetched. */
  isLoading?: boolean
  className?: string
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
  isLoading = false,
  className,
}: CalendarToolbarProps) {
  const t = useTranslations('CALENDARS.toolbar')
  const locale = useLocale()
  const isMobile = useIsMobile()

  const dateFnsLocale = useMemo(() => getDateFnsLocale(locale), [locale])

  const weekMonthDisplay = useMemo(() => {
    // Same week start as the grid: the locale's (Sunday in en, Monday in fr).
    const weekStart = startOfWeek(date, { locale: dateFnsLocale })
    const weekEnd = addDays(weekStart, 6)

    if (isSameMonth(weekStart, weekEnd)) {
      return format(weekStart, 'MMMM yyyy', { locale: dateFnsLocale })
    }
    return `${format(weekStart, 'MMM', { locale: dateFnsLocale })} – ${format(weekEnd, 'MMM yyyy', { locale: dateFnsLocale })}`
  }, [date, dateFnsLocale])

  const dayDisplay = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date),
    [date, locale]
  )

  // The schedule lists the 30 days from the selected day.
  const scheduleDisplay = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).formatRange(date, addDays(date, SCHEDULE_DAYS)),
    [date, locale]
  )

  const monthDisplay = useMemo(() => {
    return format(date, 'MMMM yyyy', { locale: dateFnsLocale })
  }, [date, dateFnsLocale])

  // The visible title only names the month of a week: say which days it covers.
  const spokenPeriod = useMemo(() => {
    if (view === Views.MONTH) return monthDisplay
    if (view === Views.AGENDA) return scheduleDisplay
    if (view !== Views.WEEK) return dayDisplay
    const weekStart = startOfWeek(date, { locale: dateFnsLocale })
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).formatRange(weekStart, addDays(weekStart, 6))
  }, [
    view,
    date,
    locale,
    dateFnsLocale,
    monthDisplay,
    scheduleDisplay,
    dayDisplay,
  ])

  const [previousLabel, nextLabel] =
    view === Views.MONTH
      ? [t('previous_month.string'), t('next_month.string')]
      : view === Views.WEEK
        ? [t('previous_week.string'), t('next_week.string')]
        : view === Views.AGENDA
          ? [t('previous_period.string'), t('next_period.string')]
          : [t('previous_day.string'), t('next_day.string')]

  return (
    <div
      className={cn(
        'mb-4 flex flex-wrap items-center justify-between gap-2 border-b p-2',
        isMobile && 'gap-2',
        className
      )}
    >
      <h1 className="sr-only">{t('title.string')}</h1>
      <h2
        id={CALENDAR_PERIOD_ID}
        tabIndex={-1}
        className="sr-only"
        aria-live="polite"
      >
        {spokenPeriod}
      </h2>
      <div className={cn('flex items-center gap-2', isMobile && 'flex-1')}>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size={isMobile ? 'sm' : 'icon'}
            onClick={onNavigatePrevious}
            aria-label={previousLabel}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size={isMobile ? 'sm' : 'default'}
            onClick={onNavigateToday}
          >
            {t('today.string')}
          </Button>
          <Button
            variant="outline"
            size={isMobile ? 'sm' : 'icon'}
            onClick={onNavigateNext}
            aria-label={nextLabel}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <span role="status" className="flex items-center">
          {isLoading && (
            <>
              <Spinner className="text-muted-foreground" />
              <span className="sr-only">{t('loadingEvents.string')}</span>
            </>
          )}
        </span>

        {!isMobile && (
          <>
            {view === Views.WEEK && (
              <div aria-hidden className="font-bold">
                {weekMonthDisplay}
              </div>
            )}
            {isSingleDayView(view) && (
              <CalendarDayDatePicker
                date={date}
                onDateSelect={onNavigateDate}
                label={<span className="font-bold">{dayDisplay}</span>}
              />
            )}
            {view === Views.MONTH && (
              <div aria-hidden className="font-bold">
                {monthDisplay}
              </div>
            )}
            {view === Views.AGENDA && (
              <div aria-hidden className="font-bold">
                {scheduleDisplay}
              </div>
            )}
          </>
        )}
      </div>

      <div className={cn('flex items-center gap-2', isMobile && 'flex-wrap')}>
        <Select
          value={view}
          onValueChange={(value) => onViewChange(value as CalendarViewMode)}
        >
          <SelectTrigger
            aria-label={t('selectView.string')}
            className={cn(
              'w-auto',
              isMobile ? 'min-w-[90px]' : 'min-w-[100px]'
            )}
          >
            <SelectValue placeholder={t('selectView.string')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={Views.DAY}>{t('views.day.string')}</SelectItem>
            <SelectItem value={DAY_BY_CALENDAR_VIEW}>
              {t('views.dayByCalendar.string')}
            </SelectItem>
            <SelectItem value={Views.WEEK}>{t('views.week.string')}</SelectItem>
            <SelectItem value={Views.MONTH}>
              {t('views.month.string')}
            </SelectItem>
            <SelectItem value={Views.AGENDA}>
              {t('views.schedule.string')}
            </SelectItem>
          </SelectContent>
        </Select>

        {!isMobile && (
          <TimezoneSelect
            value={timezone}
            onValueChange={onTimezoneChange}
            aria-label={t('timezone.string')}
            className="w-[280px]"
          />
        )}
      </div>

      {isMobile && (
        <div className="flex w-full items-center justify-center text-sm font-bold">
          {view === Views.WEEK && <span aria-hidden>{weekMonthDisplay}</span>}
          {isSingleDayView(view) && (
            <CalendarDayDatePicker
              date={date}
              onDateSelect={onNavigateDate}
              label={<span>{dayDisplay}</span>}
            />
          )}
          {view === Views.MONTH && <span aria-hidden>{monthDisplay}</span>}
          {view === Views.AGENDA && <span aria-hidden>{scheduleDisplay}</span>}
        </div>
      )}
    </div>
  )
}

export default CalendarToolbar
