import type { CalendarEvent } from '@/features/calendars/calendars-types'
import { useEventStateLabel } from '@/features/calendars/hooks/use-event-state-label'
import {
  getEventDisplayState,
  type EventDisplayState,
} from '@/features/calendars/utils/event-appearance'
import {
  formatEventDateLabel,
  getDateFormat,
} from '@/features/calendars/utils/format-event-range'
import { useAppSelector } from '@/lib/redux/hooks'
import { useLocale, useTranslations } from 'next-intl'
import { createContext, useContext } from 'react'

type SpokenEvent = CalendarEvent & {
  start: Date
  end: Date
  displayState?: EventDisplayState
}

/** Name of each displayed calendar, by the id its events refer to. */
export const CalendarNamesContext = createContext<Record<string, string>>({})

/**
 * What the views only show by position, color or strikethrough, as text for
 * screen readers: `when` is the date and time, `source` the calendar and the
 * recurrence, `state` the answer or cancellation.
 */
export function useSpokenEvent() {
  const t = useTranslations('CALENDARS')
  const locale = useLocale()
  const calendarNames = useContext(CalendarNamesContext)
  const stateLabel = useEventStateLabel()
  const userEmail = useAppSelector((state) => state.auth.user?.email)

  return (event: SpokenEvent) => {
    const when = event.all_day
      ? `${formatEventDateLabel(event.start, event.end, true, locale)}, ${t('grid.all_day.string')}`
      : getDateFormat(locale, {
          dateStyle: 'full',
          timeStyle: 'short',
        }).formatRange(event.start, event.end)

    const isRecurring = Boolean(
      event.recurrence || event.recurrence_rule || event.recurrence_id
    )
    const source = [
      calendarNames[event.calendar_id ?? event.calendar_key ?? ''],
      isRecurring && t('grid.recurring.string'),
    ]
      .filter(Boolean)
      .join(', ')

    return {
      when,
      source,
      state: stateLabel(
        event.displayState ?? getEventDisplayState(event, userEmail)
      ),
    }
  }
}
