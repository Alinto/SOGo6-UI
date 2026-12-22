import type { CalendarEvent } from '@/features/calendars/calendars-types'
import { formatEventDateLabel } from '@/features/calendars/utils/format-event-range'
import { useAppSelector } from '@/lib/redux/hooks'
import { useLocale, useTranslations } from 'next-intl'
import { createContext, useContext } from 'react'

type SpokenEvent = CalendarEvent & { start: Date; end: Date }

/** Name of each displayed calendar, by the id its events refer to. */
export const CalendarNamesContext = createContext<Record<string, string>>({})

/**
 * What the views only show by position, color or strikethrough, as text for
 * screen readers. `when` is the date and time, `details` all the rest.
 */
export function useSpokenEvent() {
  const t = useTranslations('CALENDARS')
  const locale = useLocale()
  const calendarNames = useContext(CalendarNamesContext)
  const userEmail = useAppSelector((state) => state.auth.user?.email)
    ?.trim()
    .toLowerCase()

  return (event: SpokenEvent) => {
    const when = event.all_day
      ? `${formatEventDateLabel(event.start, event.end, true, locale)}, ${t('grid.all_day.string')}`
      : new Intl.DateTimeFormat(locale, {
          dateStyle: 'full',
          timeStyle: 'short',
        }).formatRange(event.start, event.end)

    const isRecurring = Boolean(
      event.recurrence || event.recurrence_rule || event.recurrence_id
    )
    const isAnswerExpected = event.attendees?.some(
      (attendee) =>
        attendee.status === 'needs-action' &&
        attendee.email.trim().toLowerCase() === userEmail
    )

    const details = [
      event.location,
      calendarNames[event.calendar_id ?? event.calendar_key ?? ''],
      isRecurring && t('grid.recurring.string'),
      event.status === 'cancelled' && t('grid.cancelled.string'),
      isAnswerExpected && t('grid.answer_expected.string'),
    ]
      .filter(Boolean)
      .join(', ')

    return { when, details }
  }
}
