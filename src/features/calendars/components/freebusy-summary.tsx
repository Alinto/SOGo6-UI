'use client'

import { announce } from '@/lib/a11y/announcer'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect } from 'react'
import type { AvailabilityData, TeamMember } from './utils'

interface FreeBusySummaryProps {
  teamMembers: TeamMember[]
  data: AvailabilityData
  isLoading?: boolean
  /** Bounds of the days shown by the grid, end excluded. */
  shownRange: { start: Date; end: Date }
  /** Real instants of the event being planned. */
  chosenTime?: { start: Date; end: Date }
}

type Span = { start: number; end: number }

/** Busy times in order, without the overlaps and the per-day copies. */
function mergeBusyPeriods(byDay: AvailabilityData[string] = {}): Span[] {
  const spans = Object.values(byDay)
    .flat()
    .map(({ from, to }) => ({
      start: new Date(from).getTime(),
      end: new Date(to).getTime(),
    }))
    .sort((a, b) => a.start - b.start)

  const merged: Span[] = []
  for (const span of spans) {
    const last = merged.at(-1)
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end)
    else merged.push({ ...span })
  }
  return merged
}

/** The free/busy grid, which only speaks by colors, as text (screen readers). */
export function FreeBusySummary({
  teamMembers,
  data,
  isLoading,
  shownRange,
  chosenTime,
}: FreeBusySummaryProps) {
  const t = useTranslations('CALENDARS')
  const locale = useLocale()

  const people = teamMembers.map(({ name, email }) => ({
    email,
    name: name?.trim() || email,
    busy: mergeBusyPeriods(data[email]),
  }))

  let verdict = ''
  if (
    !isLoading &&
    people.length > 0 &&
    chosenTime &&
    chosenTime.start < chosenTime.end
  ) {
    const start = chosenTime.start.getTime()
    const end = chosenTime.end.getTime()
    const busyNames = people
      .filter(({ busy }) => busy.some((b) => b.start < end && b.end > start))
      .map(({ name }) => name)
    verdict =
      busyNames.length === 0
        ? t('eventForm.attendees.summary.all_free.string')
        : t('eventForm.attendees.summary.some_busy.string', {
            names: busyNames.join(', '),
          })
  }

  useEffect(() => {
    announce(verdict)
  }, [verdict])

  const dayFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'full' })
  const slotFormat = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
  })
  const rangeStart = shownRange.start.getTime()
  const rangeEnd = shownRange.end.getTime()

  return (
    <div className="sr-only">
      {verdict && <p>{verdict}</p>}
      <p>
        {t('eventForm.attendees.summary.range.string', {
          range: dayFormat.formatRange(rangeStart, rangeEnd - 1),
        })}
      </p>
      <ul>
        {people.map(({ email, name, busy }) => {
          const slots = busy
            .filter((b) => b.start < rangeEnd && b.end > rangeStart)
            .map((b) =>
              slotFormat.formatRange(
                Math.max(b.start, rangeStart),
                Math.min(b.end, rangeEnd)
              )
            )
          return (
            <li key={email}>
              {slots.length === 0
                ? t('eventForm.attendees.summary.free.string', { name })
                : t('eventForm.attendees.summary.busy.string', {
                    name,
                    slots: slots.join('; '),
                  })}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
