'use client'

import { type CalendarEvent } from '@/features/calendars'
import { eventOverlapsDay } from '@/features/calendars/utils/all-day-range'
import { formatEventTimeLabel } from '@/features/calendars/utils/format-event-range'
import { useDrag } from '@use-gesture/react'
import { addDays } from 'date-fns'
import { motion, useReducedMotion } from 'framer-motion'
import { CalendarDays } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'
import EventRow, { type ListedEvent } from './event-row'

interface MobileDayViewProps {
  date: Date
  events: ListedEvent[]
  calendarColorMap: Record<string, string | undefined>
  defaultColor: string
  onNavigate: (date: Date) => void
  onEventClick?: (event: CalendarEvent) => void
}

const SWIPE_DISTANCE = 50
const SWIPE_VELOCITY = 0.5

export function MobileDayView({
  date,
  events,
  calendarColorMap,
  defaultColor,
  onNavigate,
  onEventClick,
}: MobileDayViewProps) {
  const t = useTranslations('CALENDARS')
  const locale = useLocale()
  const reducedMotion = useReducedMotion()
  // Side the next day comes from: 1 right (next), -1 left, 0 no slide.
  const [direction, setDirection] = useState(0)

  const dayEvents = useMemo(
    () =>
      events
        .filter((event) => eventOverlapsDay(event, date))
        .sort(
          (a, b) =>
            Number(b.all_day ?? false) - Number(a.all_day ?? false) ||
            new Date(a.start).getTime() - new Date(b.start).getTime()
        ),
    [events, date]
  )

  const bind = useDrag(
    ({ movement: [mx], velocity: [vx], last }) => {
      if (!last) return
      if (Math.abs(mx) <= SWIPE_DISTANCE && vx <= SWIPE_VELOCITY) return
      const next = mx < 0 ? 1 : -1
      setDirection(next)
      onNavigate(addDays(date, next))
    },
    { axis: 'x', filterTaps: true }
  )

  return (
    <div
      {...bind()}
      className="bg-background h-full overflow-x-hidden overflow-y-auto"
      style={{ touchAction: 'pan-y' }}
    >
      <motion.div
        key={date.toDateString()}
        initial={reducedMotion ? false : { opacity: 0, x: direction * 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.15 }}
        // Room for the floating create button under the last event.
        className="px-3 pt-3 pb-28"
      >
        <div className="mb-1 flex items-baseline justify-between gap-2 px-2">
          <h2 className="text-base font-semibold first-letter:uppercase">
            {new Intl.DateTimeFormat(locale, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            }).format(date)}
          </h2>
          {dayEvents.length > 0 && (
            <span className="text-muted-foreground shrink-0 text-xs">
              {t('mobile.weekView.eventsCount.string', {
                count: dayEvents.length,
              })}
            </span>
          )}
        </div>

        {dayEvents.length === 0 ? (
          <div className="text-muted-foreground flex flex-col items-center py-12 text-center">
            <CalendarDays
              aria-hidden="true"
              className="mb-2 size-10 opacity-40"
            />
            <p className="text-sm">{t('mobile.noEvents.string')}</p>
          </div>
        ) : (
          dayEvents.map((event) => (
            <EventRow
              key={event.id ?? event.key}
              event={event}
              color={calendarColorMap[event.calendar_id ?? ''] || defaultColor}
              timeLabel={
                formatEventTimeLabel(
                  new Date(event.start),
                  new Date(event.end),
                  event.all_day ?? false,
                  locale
                ) ?? t('eventForm.allDay.label.string')
              }
              onClick={onEventClick}
            />
          ))
        )}
      </motion.div>
    </div>
  )
}
