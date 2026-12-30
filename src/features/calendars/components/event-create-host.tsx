'use client'

import { useGetCalendarsQuery } from '@/features/calendars'
import { clearCreateEventRequest } from '@/features/calendars/store/calendar-ui-slice'
import { isCalendarWritable } from '@/features/calendars/utils/is-calendar-writable'
import {
  newEventBounds,
  newEventMinutes,
} from '@/features/calendars/utils/new-event-slot'
import { pickPreferredCalendar } from '@/features/calendars/utils/pick-preferred-calendar'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { memo, useEffect, useState } from 'react'
import EventCreateDialog from './event-create-dialog'

interface EventDraft {
  slot: { start: Date; end: Date }
  calendarKey: string
}

function EventCreateHost() {
  const dispatch = useAppDispatch()
  const requested = useAppSelector(
    (state) => state.calendarUi.createEventRequested
  )
  const shownDate = useAppSelector((state) => state.calendarUi.shownDate)
  const { data: calendars, isLoading } = useGetCalendarsQuery()
  const [draft, setDraft] = useState<EventDraft | null>(null)
  const [seenRequest, setSeenRequest] = useState(false)
  const ready = !isLoading && calendars !== undefined

  if (ready && requested && !seenRequest) {
    setSeenRequest(true)
    const preferred = pickPreferredCalendar(calendars)
    const calendarKey = preferred?.key ?? preferred?.id
    if (calendarKey && isCalendarWritable(preferred)) {
      setDraft({
        slot: newEventBounds(
          shownDate === null ? null : new Date(shownDate),
          new Date(),
          newEventMinutes(preferred)
        ),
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
