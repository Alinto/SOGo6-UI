'use client'

import { eventOverlapsDay } from '@/features/calendars/utils/all-day-range'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { addDays, startOfWeek } from 'date-fns'
import { useLocale } from 'next-intl'
import type { ListedEvent } from './event-row'
import MobileDayCell from './mobile-day-cell'

interface MobileWeekViewProps {
  date: Date
  events: ListedEvent[]
  calendarColorMap: Record<string, string | undefined>
  defaultColor: string
  onDateSelect: (date: Date) => void
}

/** The seven days of the week on one line, to pick the day listed below. */
export function MobileWeekView({
  date,
  events,
  calendarColorMap,
  defaultColor,
  onDateSelect,
}: MobileWeekViewProps) {
  const locale = useLocale()
  // Same first day as the desktop grid: the one of the locale.
  const weekStart = startOfWeek(date, { locale: getDateFnsLocale(locale) })
  const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: 'short' })

  return (
    <div className="grid grid-cols-7 border-b px-2 py-2">
      {Array.from({ length: 7 }, (_, index) => {
        const day = addDays(weekStart, index)
        return (
          <div key={day.toDateString()} className="flex min-w-0 flex-col">
            <span
              aria-hidden="true"
              className="text-muted-foreground truncate text-center text-xs"
            >
              {weekdayFormat.format(day)}
            </span>
            <MobileDayCell
              day={day}
              selectedDate={date}
              colors={events
                .filter((event) => eventOverlapsDay(event, day))
                .map(
                  (event) =>
                    calendarColorMap[event.calendar_id ?? ''] || defaultColor
                )}
              onSelect={onDateSelect}
            />
          </div>
        )
      })}
    </div>
  )
}
