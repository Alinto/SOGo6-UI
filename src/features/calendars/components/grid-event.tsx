'use client'

import type { CalendarEvent } from '@/features/calendars/calendars-types'
import { useSpokenEvent } from '@/features/calendars/hooks/use-spoken-event'
import type { EventDisplayState } from '@/features/calendars/utils/event-appearance'
import { isEventStruck } from '@/features/calendars/utils/event-appearance'
import { cn } from '@/lib/utils'
import { MapPin } from 'lucide-react'
import { useLocale } from 'next-intl'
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
  /** Only given in month cells and the all-day row. */
  slotStart?: Date
}

/** Under this length the block only has room for one line. */
const ONE_LINE_MINUTES = 45
/** From this length there is room for the location under the time. */
const LOCATION_MINUTES = 90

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

/**
 * What follows the title for screen readers: the full date and time, the
 * place, the calendar and the state, which the grid shows by position and
 * color. The visible time and place are hidden from them, not to be read twice.
 */
function SpokenDetails({ event }: { event: GridEventData }) {
  const { when, source, state } = useSpokenEvent()(event)
  const text = ['', state, when, event.location, source]
    .filter((part, index) => index === 0 || part)
    .join(', ')
  return <span className="sr-only">{text}</span>
}

/**
 * Makes an event a control. The library only does it for the blocks of the
 * time grid; month cells and the all-day row are plain elements.
 */
function EventControl({
  isControl,
  children,
}: {
  isControl: boolean
  children: ReactNode
}) {
  if (!isControl) return children
  return (
    <button
      type="button"
      className="focus-visible:ring-ring block w-full cursor-[inherit] rounded-sm text-left focus-visible:ring-2 focus-visible:outline-none"
    >
      {children}
    </button>
  )
}

/** Block of the day and week grids: the title first, then the time. */
function TimeGridEvent({ event, isAllDay, slotStart }: GridEventProps) {
  const timeFormat = useTimeFormat()
  const struck = event.displayState && isEventStruck(event.displayState)
  const title = (
    <span className={cn('font-semibold', struck && 'line-through')}>
      {event.title}
    </span>
  )

  if (isAllDay || event.allDay) {
    return (
      <EventControl isControl={Boolean(slotStart)}>
        <WithLabels categories={event.categories}>
          <span className="relative block truncate text-xs leading-5">
            {title}
            <SpokenDetails event={event} />
          </span>
        </WithLabels>
      </EventControl>
    )
  }

  const minutes = (event.end.getTime() - event.start.getTime()) / 60_000
  // Shared parts are written once: 10:00 – 11:00 AM.
  const range = timeFormat.formatRange(event.start, event.end)

  if (minutes <= ONE_LINE_MINUTES) {
    const startSuffix = `, ${timeFormat.format(event.start)}`
    return (
      <EventControl isControl={Boolean(slotStart)}>
        <WithLabels categories={event.categories}>
          {/* One line: the time wraps out of sight rather than being cut. */}
          <span className="relative flex h-4 flex-wrap overflow-hidden text-xs leading-4">
            <span className="max-w-full truncate">
              {title}
              <SpokenDetails event={event} />
            </span>
            <span aria-hidden="true" className="shrink-0 opacity-80">
              {startSuffix}
            </span>
          </span>
        </WithLabels>
      </EventControl>
    )
  }

  return (
    <EventControl isControl={Boolean(slotStart)}>
      <WithLabels categories={event.categories}>
        <span className="relative flex min-w-0 flex-col text-xs leading-4">
          <span
            className={
              minutes < LOCATION_MINUTES
                ? 'truncate'
                : 'line-clamp-2 break-words whitespace-normal'
            }
          >
            {title}
            <SpokenDetails event={event} />
          </span>
          <span aria-hidden="true" className="truncate opacity-80">
            {range}
          </span>
          {minutes >= LOCATION_MINUTES && event.location && (
            <span
              aria-hidden="true"
              className="flex min-w-0 items-center gap-1 opacity-80"
            >
              <MapPin className="size-3 shrink-0" />
              <span className="truncate">{event.location}</span>
            </span>
          )}
        </span>
      </WithLabels>
    </EventControl>
  )
}

/**
 * Line of a month cell: start time then title. In a narrow cell only the
 * title shows.
 */
function MonthEvent({ event, slotStart }: GridEventProps) {
  const timeFormat = useTimeFormat()
  const struck = event.displayState && isEventStruck(event.displayState)

  return (
    <EventControl isControl={Boolean(slotStart)}>
      <span className="@container block">
        <WithLabels categories={event.categories}>
          <span className="relative block truncate text-xs leading-5">
            {!event.allDay && (
              <span
                aria-hidden="true"
                className="tabular-nums opacity-80 @max-[6.5rem]:hidden"
              >
                {timeFormat.format(event.start)}{' '}
              </span>
            )}
            <span className={cn('font-medium', struck && 'line-through')}>
              {event.title}
            </span>
            <SpokenDetails event={event} />
          </span>
        </WithLabels>
      </span>
    </EventControl>
  )
}

export const TimeGridEventContent = memo(TimeGridEvent)
export const MonthEventContent = memo(MonthEvent)
