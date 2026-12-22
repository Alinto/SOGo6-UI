'use client'

import { isSameDay } from 'date-fns'
import { useLocale, useTranslations } from 'next-intl'
import { createContext, useContext, useEffect, useRef } from 'react'
import type { DateHeaderProps, ShowMoreProps } from 'react-big-calendar'

/** Opens a day in the day view. */
export const ShowDayContext = createContext<(date: Date) => void>(() => {})

function useFullDate(date: Date) {
  return new Intl.DateTimeFormat(useLocale(), { dateStyle: 'full' }).format(
    date
  )
}

/** Day header of the week view, inside the button the library renders. */
export function WeekDayHeader({ date, label }: { date: Date; label: string }) {
  const fullDate = useFullDate(date)
  const isToday = isSameDay(date, new Date())
  const ref = useRef<HTMLDivElement>(null)

  // The button is not ours: `aria-current` can only be set from here.
  useEffect(() => {
    const button = ref.current?.closest('button')
    if (!button || !isToday) return
    button.setAttribute('aria-current', 'date')
    return () => button.removeAttribute('aria-current')
  }, [isToday])

  return (
    <div
      ref={ref}
      className="rbc-header-content"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <span aria-hidden>{label}</span>
      <span className="sr-only">{fullDate}</span>
    </div>
  )
}

/** Day number of the month view: opens the day, from the keyboard only. */
export function MonthDateHeader({ date, label, onDrillDown }: DateHeaderProps) {
  const fullDate = useFullDate(date)

  return (
    <button
      type="button"
      className="sogo-month-date-header"
      aria-label={fullDate}
      aria-current={isSameDay(date, new Date()) ? 'date' : undefined}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={onDrillDown}
    >
      {label}
    </button>
  )
}

/** The library's "+3 more" button, with the day it is about. */
export function MonthShowMore({ count, slotDate }: ShowMoreProps) {
  const t = useTranslations('CALENDARS')
  const showDay = useContext(ShowDayContext)
  const fullDate = useFullDate(slotDate)

  return (
    <button
      type="button"
      className="rbc-button-link rbc-show-more"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        showDay(slotDate)
      }}
    >
      {t('grid.show_more.string', { count })}
      <span className="sr-only">{[',', fullDate].join(' ')}</span>
    </button>
  )
}
