'use client'

import type { CalendarEvent } from '@/features/calendars'
import { useSpokenEvent } from '@/features/calendars/hooks/use-spoken-event'
import { memo } from 'react'
import type { EventProps } from 'react-big-calendar'

type GridCalendarEvent = CalendarEvent & {
  start: Date
  end: Date
  allDay: boolean
}

/**
 * Content of an event in the calendar grid. It looks like the default one (the
 * title), and adds for screen readers what the grid only shows by position and
 * color: date, time, calendar, cancellation.
 */
function GridEvent({ event, title, slotStart }: EventProps<GridCalendarEvent>) {
  const { when, details } = useSpokenEvent()(event)

  const content = (
    <>
      {title}
      <span className="sr-only">
        {['', when, details]
          .filter((part, index) => index === 0 || part)
          .join(', ')}
      </span>
    </>
  )

  // Only the cells of the month view and of the all-day row get a slotStart.
  // They are plain divs, while the time grid already makes its events buttons.
  if (!slotStart) return content

  return (
    <button
      type="button"
      className="block w-full cursor-[inherit] truncate text-left"
    >
      {content}
    </button>
  )
}

export default memo(GridEvent)
