'use client'

import { eventOverlapsDay } from '@/features/calendars/utils/all-day-range'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { useLocale } from 'next-intl'
import type { ListedEvent } from './event-row'
import MobileDayCell from './mobile-day-cell'

interface MobileMonthViewProps {
  date: Date
  events: ListedEvent[]
  calendarColorMap: Record<string, string | undefined>
  defaultColor: string
  onDateSelect: (date: Date) => void
}

/** Month grid with event dots; the toolbar arrows change the month. */
export function MobileMonthView({
  date,
  events,
  calendarColorMap,
  defaultColor,
  onDateSelect,
}: MobileMonthViewProps) {
  const locale = useLocale()
  const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })

  // Same first day as the desktop grid: the one of the locale.
  const options = { locale: getDateFnsLocale(locale) }
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(date), options),
    end: endOfWeek(endOfMonth(date), options),
  })

  return (
    <div className="bg-background shrink-0 border-b px-2 py-1">
      <div className="grid grid-cols-7">
        {days.slice(0, 7).map((day) => (
          <span
            key={day.toDateString()}
            aria-hidden="true"
            className="text-muted-foreground py-1 text-center text-xs"
          >
            {weekdayFormat.format(day)}
          </span>
        ))}
        {days.map((day) => (
          <MobileDayCell
            key={day.toDateString()}
            day={day}
            selectedDate={date}
            outside={!isSameMonth(day, date)}
            colors={events
              .filter((event) => eventOverlapsDay(event, day))
              .map(
                (event) =>
                  calendarColorMap[event.calendar_id ?? ''] || defaultColor
              )}
            onSelect={onDateSelect}
          />
        ))}
      </div>
    </div>
  )
}
