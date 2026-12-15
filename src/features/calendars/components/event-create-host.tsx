'use client'

import { useGetCalendarsQuery } from '@/features/calendars'
import { clearCreateEventRequest } from '@/features/calendars/store/calendar-ui-slice'
import { isCalendarWritable } from '@/features/calendars/utils/is-calendar-writable'
import { pickPreferredCalendar } from '@/features/calendars/utils/pick-preferred-calendar'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { memo, useEffect, useState } from 'react'
import type { SlotInfo } from 'react-big-calendar'
import EventCreateDialog from './event-create-dialog'

const DEFAULT_EVENT_MINUTES = 60

/** Next :00 or :30 after `date`, so a new event does not start mid-slot. */
function nextHalfHour(date: Date): Date {
  const next = new Date(date)
  next.setSeconds(0, 0)
  next.setMinutes(next.getMinutes() < 30 ? 30 : 60)
  return next
}

interface EventDraft {
  slot: SlotInfo
  calendarKey: string
}

function EventCreateHost() {
  const dispatch = useAppDispatch()
  const requested = useAppSelector(
    (state) => state.calendarUi.createEventRequested
  )
  const { data: calendars, isLoading } = useGetCalendarsQuery()
  const [draft, setDraft] = useState<EventDraft | null>(null)
  const [seenRequest, setSeenRequest] = useState(false)
  const ready = !isLoading && calendars !== undefined

  if (ready && requested && !seenRequest) {
    setSeenRequest(true)
    const preferred = pickPreferredCalendar(calendars)
    const calendarKey = preferred?.key ?? preferred?.id
    if (calendarKey && isCalendarWritable(preferred)) {
      const start = nextHalfHour(new Date())
      setDraft({
        slot: {
          start,
          end: new Date(start.getTime() + DEFAULT_EVENT_MINUTES * 60_000),
          slots: [],
          action: 'click',
        },
        calendarKey,
      })
    }
  }

  if (!requested && seenRequest) {
    setSeenRequest(false)
  }

  useEffect(() => {
    if (!ready || !requested) return
    dispatch(clearCreateEventRequest())
  }, [dispatch, ready, requested])

  return (
    <EventCreateDialog
      selectedSlot={draft?.slot ?? null}
      calendarKey={draft?.calendarKey ?? ''}
      calendars={calendars ?? []}
      onClose={() => setDraft(null)}
    />
  )
}

export default memo(EventCreateHost)
