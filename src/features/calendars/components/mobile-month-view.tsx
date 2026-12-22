'use client'

import { Button } from '@/components/ui/button'
import { type CalendarEvent } from '@/features/calendars'
import { eventOverlapsDay } from '@/features/calendars/utils/all-day-range'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { cn } from '@/lib/utils'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useMemo } from 'react'

type CalendarEventWithDate = CalendarEvent & {
  start: Date
  end: Date
}

interface MobileMonthViewProps {
  date: Date
  events: CalendarEventWithDate[]
  onDateSelect: (date: Date) => void
  onNavigate: (date: Date) => void
}

export function MobileMonthView({
  date,
  events,
  onDateSelect,
  onNavigate,
}: MobileMonthViewProps) {
  const t = useTranslations('CALENDARS')
  const locale = useLocale()
  const dateFnsLocale = useMemo(() => getDateFnsLocale(locale), [locale])

  // Get all days to display in the calendar (including padding days)
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(date)
    const monthEnd = endOfMonth(date)
    const calendarStart = startOfWeek(monthStart, {
      weekStartsOn: 1,
      locale: dateFnsLocale,
    })
    const calendarEnd = endOfWeek(monthEnd, {
      weekStartsOn: 1,
      locale: dateFnsLocale,
    })

    return eachDayOfInterval({ start: calendarStart, end: calendarEnd })
  }, [date, dateFnsLocale])

  // Get weekday headers (Mo, Tu, We, etc.)
  const weekDayHeaders = useMemo(() => {
    const firstWeek = calendarDays.slice(0, 7)
    return firstWeek.map((day) =>
      format(day, 'EEEEEE', { locale: dateFnsLocale })
    )
  }, [calendarDays, dateFnsLocale])

  const countEventsOnDay = (day: Date) =>
    events.filter((event) => eventOverlapsDay(event, day)).length

  // Handle day click - navigate to month if clicking on a day from another month
  const handleDayClick = (day: Date) => {
    const isCurrentMonth = isSameMonth(day, date)
    if (!isCurrentMonth) {
      // Navigate to the month of the clicked day
      onNavigate(day)
    }
    // Always select the clicked day
    onDateSelect(day)
  }

  // Navigation handlers
  const handlePreviousMonth = () => {
    onNavigate(subMonths(date, 1))
  }

  const handleNextMonth = () => {
    onNavigate(addMonths(date, 1))
  }

  return (
    <div className="bg-background flex shrink-0 flex-col gap-3 overflow-hidden border-b p-4">
      {/* Header with month navigation */}
      <div className="flex min-w-0 items-center justify-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={handlePreviousMonth}
          aria-label={t('toolbar.previous_month.string')}
          className="h-8 w-8 shrink-0"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleNextMonth}
          aria-label={t('toolbar.next_month.string')}
          className="h-8 w-8 shrink-0"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1 overflow-hidden">
        {/* Weekday headers */}
        {weekDayHeaders.map((dayName, index) => (
          <div
            key={`header-${index}`}
            aria-hidden
            className="text-muted-foreground flex h-8 min-w-0 items-center justify-center truncate text-xs font-medium"
          >
            {dayName}
          </div>
        ))}

        {/* Calendar days */}
        {calendarDays.map((day, index) => {
          const isToday = isSameDay(day, new Date())
          const isSelected = isSameDay(day, date)
          const isCurrentMonth = isSameMonth(day, date)
          const eventCount = countEventsOnDay(day)

          return (
            <button
              key={`day-${index}`}
              onClick={() => handleDayClick(day)}
              className={cn(
                'relative flex h-10 w-full min-w-0 flex-col items-center justify-center rounded-md text-sm transition-colors',
                // Current month vs other months
                isCurrentMonth
                  ? 'text-foreground'
                  : 'text-muted-foreground opacity-40',
                // Today highlight
                isToday && 'bg-primary text-primary-foreground font-bold',
                // Selected day
                isSelected &&
                  !isToday &&
                  'bg-accent text-accent-foreground font-semibold',
                // Hover state - allow hover even for other months
                'hover:bg-accent/50 cursor-pointer'
              )}
              aria-label={[
                new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(
                  day
                ),
                eventCount > 0 &&
                  t('mobile.weekView.eventsCount.string', {
                    count: eventCount,
                  }),
              ]
                .filter(Boolean)
                .join(', ')}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
            >
              <span className="w-full truncate text-center">
                {format(day, 'd')}
              </span>

              {/* Event indicator dot - show for all months */}
              {eventCount > 0 && (
                <div
                  className={cn(
                    'absolute bottom-1 h-1 w-1 shrink-0 rounded-full',
                    isToday
                      ? 'bg-primary-foreground'
                      : isSelected
                        ? 'bg-accent-foreground'
                        : 'bg-primary'
                  )}
                  aria-hidden="true"
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
