'use client'

import type { CalendarEvent } from '@/features/calendars/calendars-types'
import type { EventDisplayState } from '@/features/calendars/utils/event-appearance'
import { isEventStruck } from '@/features/calendars/utils/event-appearance'
import { cn } from '@/lib/utils'
import { MapPin } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { memo, type ReactNode } from 'react'
import EventLabelBars from './labels/event-label-bars'

export type GridEventData = CalendarEvent & {
  start: Date
  end: Date
  allDay: boolean
  displayState?: EventDisplayState
}

interface GridEventProps {
  event: GridEventData
  /** Set by react-big-calendar in month cells and the all-day row. */
  isAllDay?: boolean
}

/** Under this length the block only has room for one line. */
const ONE_LINE_MINUTES = 45
/** From this length there is room for the location under the time. */
const LOCATION_MINUTES = 90

function useStateLabel(state: EventDisplayState | undefined): string | null {
  const t = useTranslations('CALENDARS.eventState')
  switch (state) {
    case 'cancelled':
      return t('cancelled.string')
    case 'declined':
      return t('declined.string')
    case 'tentative':
      return t('tentative.string')
    case 'unanswered':
      return t('unanswered.string')
    default:
      return null
  }
}

function useTimeFormat() {
  const locale = useLocale()
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** Text of an event, with the colors of its labels along its right edge. */
function WithLabels({
  categories,
  children,
}: {
  categories?: string[]
  children: ReactNode
}) {
  return (
    <span className="flex min-w-0 items-stretch gap-1">
      <span className="min-w-0 flex-1">{children}</span>
      <EventLabelBars categories={categories} />
    </span>
  )
}

/** Block of the day and week grids: the title first, then the time. */
function TimeGridEvent({ event, isAllDay }: GridEventProps) {
  const timeFormat = useTimeFormat()
  const stateLabel = useStateLabel(event.displayState)
  const struck = event.displayState && isEventStruck(event.displayState)
  const title = (
    <span className={cn('font-semibold', struck && 'line-through')}>
      {event.title}
    </span>
  )
  const spokenState = `, ${stateLabel}`
  const hiddenState = stateLabel && (
    <span className="sr-only">{spokenState}</span>
  )

  if (isAllDay || event.allDay) {
    return (
      <WithLabels categories={event.categories}>
        <span className="block truncate text-xs leading-5">
          {title}
          {hiddenState}
        </span>
      </WithLabels>
    )
  }

  const minutes = (event.end.getTime() - event.start.getTime()) / 60_000
  // Shared parts are written once: 10:00 – 11:00 AM.
  const range = timeFormat.formatRange(event.start, event.end)

  if (minutes <= ONE_LINE_MINUTES) {
    const startSuffix = `, ${timeFormat.format(event.start)}`
    return (
      <WithLabels categories={event.categories}>
        {/* One line: the time wraps out of sight rather than being cut. */}
        <span className="relative flex h-4 flex-wrap overflow-hidden text-xs leading-4">
          <span className="max-w-full truncate">
            {title}
            {hiddenState}
          </span>
          <span className="shrink-0 opacity-80">{startSuffix}</span>
        </span>
      </WithLabels>
    )
  }

  return (
    <WithLabels categories={event.categories}>
      <span className="flex min-w-0 flex-col text-xs leading-4">
        <span
          className={
            minutes < LOCATION_MINUTES
              ? 'truncate'
              : 'line-clamp-2 break-words whitespace-normal'
          }
        >
          {title}
          {hiddenState}
        </span>
        <span className="truncate opacity-80">{range}</span>
        {minutes >= LOCATION_MINUTES && event.location && (
          <span className="flex min-w-0 items-center gap-1 opacity-80">
            <MapPin aria-hidden="true" className="size-3 shrink-0" />
            <span className="truncate">{event.location}</span>
          </span>
        )}
      </span>
    </WithLabels>
  )
}

/**
 * Line of a month cell: start time then title. In a narrow cell only the
 * title shows; the time stays for screen readers.
 */
function MonthEvent({ event }: GridEventProps) {
  const timeFormat = useTimeFormat()
  const stateLabel = useStateLabel(event.displayState)
  const spokenState = `, ${stateLabel}`
  const struck = event.displayState && isEventStruck(event.displayState)

  return (
    <span className="@container block">
      <WithLabels categories={event.categories}>
        <span className="relative block truncate text-xs leading-5">
          {!event.allDay && (
            <span className="tabular-nums opacity-80 @max-[6.5rem]:sr-only">
              {timeFormat.format(event.start)}
            </span>
          )}{' '}
          <span className={cn('font-medium', struck && 'line-through')}>
            {event.title}
          </span>
          {stateLabel && <span className="sr-only">{spokenState}</span>}
        </span>
      </WithLabels>
    </span>
  )
}

export const TimeGridEventContent = memo(TimeGridEvent)
export const MonthEventContent = memo(MonthEvent)
