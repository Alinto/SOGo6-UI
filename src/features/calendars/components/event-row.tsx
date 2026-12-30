'use client'

import type { CalendarEvent } from '@/features/calendars/calendars-types'
import { useEventStateLabel } from '@/features/calendars/hooks/use-event-state-label'
import { useSpokenEvent } from '@/features/calendars/hooks/use-spoken-event'
import {
  getEventDisplayState,
  isEventStruck,
  type EventDisplayState,
} from '@/features/calendars/utils/event-appearance'
import { cn } from '@/lib/utils'
import { MapPin } from 'lucide-react'
import { memo, useId } from 'react'
import EventRowLabels from './labels/event-row-labels'

export type ListedEvent = CalendarEvent & {
  start: Date
  end: Date
  displayState?: EventDisplayState
}

interface EventRowProps {
  event: ListedEvent
  color: string
  /** Time range, or the "all day" label. */
  timeLabel: string
  /** Days covered, for an event longer than the day it is listed under. */
  dateLabel?: string
  onClick?: (event: ListedEvent) => void
}

/** Event of a list (schedule, mobile day): time, color, title and place. */
function EventRow({
  event,
  color,
  timeLabel,
  dateLabel,
  onClick,
}: EventRowProps) {
  const id = useId()
  const { source } = useSpokenEvent()(event)
  const state = event.displayState ?? getEventDisplayState(event)
  const struck = isEventStruck(state)
  const stateLabel = useEventStateLabel()(state)

  return (
    <div
      className={cn(
        'relative flex min-h-14 items-stretch gap-3 rounded-lg px-2 py-2 transition-colors',
        onClick && 'hover:bg-accent/60 cursor-pointer'
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'w-1 shrink-0 rounded-full',
          struck && 'opacity-40',
          state === 'unanswered' && 'opacity-60'
        )}
        style={{ backgroundColor: color }}
      />
      <div className="min-w-0 flex-1">
        <h3
          className={cn(
            'text-sm leading-5 font-medium',
            struck && 'text-muted-foreground line-through'
          )}
        >
          {onClick ? (
            <button
              type="button"
              aria-describedby={`${id}-details${stateLabel ? ` ${id}-state` : ''}`}
              onClick={() => onClick(event)}
              className="focus-visible:after:ring-ring max-w-full truncate text-left after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2"
            >
              {event.title}
            </button>
          ) : (
            event.title
          )}
        </h3>
        <div id={`${id}-details`}>
          <p className="text-muted-foreground text-xs leading-5">
            <span className="tabular-nums">{timeLabel}</span>
            {dateLabel && <span className="ml-2">{dateLabel}</span>}
          </p>
          {event.location && (
            <p className="text-muted-foreground flex items-center gap-1 text-xs leading-5">
              <MapPin aria-hidden="true" className="size-3 shrink-0" />
              <span className="truncate">{event.location}</span>
            </p>
          )}
          {event.description && (
            <p className="text-muted-foreground line-clamp-1 text-xs leading-5">
              {event.description}
            </p>
          )}
          <EventRowLabels categories={event.categories} />
          {source && <span className="sr-only">{source}</span>}
        </div>
      </div>
      {stateLabel && (
        <span
          id={`${id}-state`}
          className={cn(
            'h-fit shrink-0 rounded-full border px-2 py-0.5 text-xs',
            state === 'unanswered'
              ? 'border-foreground/40 border-dashed'
              : 'border-border text-muted-foreground'
          )}
        >
          {stateLabel}
        </span>
      )}
    </div>
  )
}

export default memo(EventRow)
