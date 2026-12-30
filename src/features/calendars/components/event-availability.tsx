'use client'

import { Button } from '@/components/ui/button'
import { skipToken } from '@reduxjs/toolkit/query'
import { CalendarClock } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { memo, useMemo, useState } from 'react'
import type { CalendarEvent, FreeBusyRequest } from '../calendars-types'
import { useWorkingHours } from '../hooks/use-working-hours'
import { useGetFreeBusyQuery } from '../store/calendars-api'
import { toWallClock } from '../utils/timezone-wall-clock'
import AvailabilitySummary from './availability-summary'
import TimelineFreeBusy from './timeline-freebusy'
import {
  addDays,
  findNextFreeSlot,
  getAttendeeAvailability,
  getFreeBusyWindow,
  getPeopleFreeBusy,
  localDayKey,
  parseCompactUtc,
  type TeamMember,
} from './utils'

interface EventAvailabilityProps {
  attendees: TeamMember[]
  /** Bounds typed in the form, as instants. */
  start: Date
  end: Date
  timeZone: string
  /** Event being edited, as stored. */
  event?: Pick<CalendarEvent, 'date_start' | 'date_end' | 'attendees'> | null
  /** Moves the event to a wall-clock time of `timeZone`; absent: read-only. */
  onPick?: (start: Date) => void
}

/** Who can attend the event, in words and hour by hour, and when to move it. */
function EventAvailability({
  attendees,
  start,
  end,
  timeZone,
  event,
  onPick,
}: EventAvailabilityProps) {
  const t = useTranslations('CALENDARS.eventForm.attendees')
  const locale = useLocale()
  const workingHours = useWorkingHours()

  const eventDay = localDayKey(toWallClock(start, timeZone))
  // Browsing starts again from the event each time the event changes day.
  const [browsed, setBrowsed] = useState({ from: eventDay, day: eventDay })
  const day = browsed.from === eventDay ? browsed.day : eventDay
  const showDay = (next: string) => setBrowsed({ from: eventDay, day: next })

  const emails = attendees.map((person) => person.email.trim()).filter(Boolean)
  const request = (dayKey: string): FreeBusyRequest | typeof skipToken =>
    emails.length > 0
      ? { target_uids: emails, ...getFreeBusyWindow(dayKey, timeZone) }
      : skipToken
  // Same request, so a single one, while the day shown is near the event.
  const eventQuery = useGetFreeBusyQuery(request(eventDay))
  const dayQuery = useGetFreeBusyQuery(request(day))

  const own = useMemo(
    () =>
      event?.date_start && event.date_end
        ? {
            start: new Date(event.date_start),
            end: new Date(event.date_end),
            emails: (event.attendees ?? []).map((person) => person.email),
          }
        : null,
    [event]
  )

  const eventData = eventQuery.data?.data
  const eventPeople = useMemo(
    () =>
      eventData ? getPeopleFreeBusy(eventData.attendees, attendees, own) : null,
    [attendees, eventData, own]
  )

  // The previous answer stays while a new one loads: only its own days count.
  const dayData = dayQuery.data?.data
  const dayWindow = getFreeBusyWindow(day, timeZone)
  const isDayLoaded =
    !!dayData &&
    parseCompactUtc(dayData.start).getTime() ===
      new Date(dayWindow.start).getTime()
  const dayPeople = useMemo(
    () =>
      isDayLoaded && dayData
        ? getPeopleFreeBusy(dayData.attendees, attendees, own)
        : null,
    [attendees, dayData, isDayLoaded, own]
  )

  const availability =
    eventPeople && !eventQuery.isFetching
      ? getAttendeeAvailability(eventPeople, start, end)
      : null
  const hasConflict =
    !!availability &&
    availability.busy.length + availability.tentative.length > 0
  const durationMs = end.getTime() - start.getTime()
  const nextSlot =
    hasConflict && onPick && eventPeople && eventData
      ? findNextFreeSlot({
          people: eventPeople,
          durationMinutes: durationMs / 60_000,
          after: start,
          until: parseCompactUtc(eventData.end),
          timeZone,
          workingHours,
        })
      : null

  return (
    <div className="mt-3 flex flex-col gap-2">
      <TimelineFreeBusy
        teamMembers={attendees}
        people={dayPeople}
        isLoading={dayQuery.isFetching}
        day={day}
        isEventDay={day === eventDay}
        start={start}
        end={end}
        timeZone={timeZone}
        workingHours={workingHours}
        onPreviousDay={() => showDay(addDays(day, -1))}
        onNextDay={() => showDay(addDays(day, 1))}
        onEventDay={() => showDay(eventDay)}
        onPick={onPick}
      />
      {/* Below the grid: its height changes, the grid must not move under the
          pointer. */}
      {availability && <AvailabilitySummary availability={availability} />}
      {nextSlot && onPick && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-auto min-h-8 self-start py-1.5 text-left whitespace-normal"
          onClick={() => onPick(toWallClock(nextSlot, timeZone))}
        >
          <CalendarClock aria-hidden="true" className="size-4" />
          {t('next_free.string', {
            time: new Intl.DateTimeFormat(locale, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
              timeZone,
            }).format(nextSlot),
          })}
        </Button>
      )}
    </div>
  )
}

export default memo(EventAvailability)
