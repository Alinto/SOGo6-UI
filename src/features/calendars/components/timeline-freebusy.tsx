'use client'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  formatHourLabel,
  usesTwelveHourClock,
} from '@/features/calendars/utils/hour-cycle'
import { cn } from '@/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { memo, useState, type CSSProperties, type MouseEvent } from 'react'
import {
  DAY_MINUTES,
  dayKeyToDate,
  DEFAULT_WORKING_DAYS,
  getVisibleRange,
  SLOT_MINUTES,
  toDaySpan,
  type DaySpan,
  type PersonFreeBusy,
  type TeamMember,
  type WorkingHours,
} from './utils'

interface TimelineFreeBusyProps {
  teamMembers: TeamMember[]
  /** Null while the day is not loaded, or when it could not be. */
  people: PersonFreeBusy[] | null
  isLoading: boolean
  /** Day shown, `yyyy-mm-dd` in `timeZone`. */
  day: string
  isEventDay: boolean
  /** Bounds of the event. */
  start: Date
  end: Date
  timeZone: string
  workingHours: WorkingHours
  workingDays?: number[]
  onPreviousDay: () => void
  onNextDay: () => void
  onEventDay: () => void
  /** Moves the event to a wall-clock time; absent: the grid is read-only. */
  onPick?: (start: Date) => void
}

/** Labels written along the hours, at most: more would touch on a phone. */
const MAX_HOUR_LABELS = 6

const HATCH =
  'bg-[repeating-linear-gradient(135deg,transparent_0_4px,hsl(var(--muted-foreground)/0.35)_4px_5px)]'
const BUSY = 'bg-muted-foreground/60'
const TENTATIVE = cn('border-muted-foreground/60 border', HATCH)

function LegendItem({
  className,
  label,
}: {
  className: string
  label: string
}) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={cn('h-3 w-5 rounded-sm', className)}
      />
      {label}
    </span>
  )
}

/**
 * One day of the attendees' calendars, a row per person, with the event drawn
 * over all of them. Clicking a time moves the event there.
 */
function TimelineFreeBusy({
  teamMembers,
  people,
  isLoading,
  day,
  isEventDay,
  start,
  end,
  timeZone,
  workingHours,
  workingDays = DEFAULT_WORKING_DAYS,
  onPreviousDay,
  onNextDay,
  onEventDay,
  onPick,
}: TimelineFreeBusyProps) {
  const t = useTranslations('CALENDARS.eventForm.attendees')
  const locale = useLocale()
  const [hovered, setHovered] = useState<number | null>(null)

  const dayDate = dayKeyToDate(day)
  const eventSpan = toDaySpan(start, end, day, timeZone)
  const range = getVisibleRange(workingHours, eventSpan)
  const length = range.to - range.from
  const durationMinutes = (end.getTime() - start.getTime()) / 60_000

  const place = ({ from, to }: DaySpan): CSSProperties => {
    const left = Math.max(from, range.from)
    const right = Math.min(to, range.to)
    return {
      left: `${((left - range.from) / length) * 100}%`,
      width: `${(Math.max(0, right - left) / length) * 100}%`,
    }
  }
  const isVisible = ({ from, to }: DaySpan) =>
    from < range.to && to > range.from
  const formatTime = (minutes: number) =>
    minutes % 60 === 0 && usesTwelveHourClock(locale)
      ? formatHourLabel(minutes / 60, locale)
      : new Intl.DateTimeFormat(locale, {
          hour: 'numeric',
          minute: '2-digit',
        }).format(dayKeyToDate(day, minutes))
  const formatSpan = ({ from, to }: DaySpan) =>
    `${formatTime(from)} – ${formatTime(to)}`

  const hours = Array.from(
    { length: length / 60 },
    (_, index) => range.from / 60 + index
  )
  const labelStep = Math.ceil(hours.length / MAX_HOUR_LABELS)

  // Hours off, on each side of the working day; the whole day at the weekend.
  const workFrom = workingHours.start * 60
  const workTo = (workingHours.end + 1) * 60
  const closed = (
    workingDays.includes(dayDate.getDay())
      ? [
          { from: 0, to: workFrom },
          { from: workTo, to: DAY_MINUTES },
        ]
      : [{ from: 0, to: DAY_MINUTES }]
  ).filter(isVisible)

  const rows = teamMembers.map((member, index) => {
    const periods = people?.[index]?.periods
    return {
      member,
      isUnknown: !!people && !periods && !isLoading,
      isPending: !periods && isLoading,
      bars: (periods ?? []).flatMap((period) => {
        const span = toDaySpan(period.start, period.end, day, timeZone)
        return span
          ? [
              {
                span,
                tentative: period.tentative,
                conflicts: period.start < end && period.end > start,
              },
            ]
          : []
      }),
    }
  })
  const hasUnknown = rows.some((row) => row.isUnknown)
  const hasTentative = rows.some((row) =>
    row.bars.some((bar) => bar.tentative && isVisible(bar.span))
  )
  const hasConflict = rows.some((row) => row.bars.some((bar) => bar.conflicts))

  const minutesAt = (event: MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const ratio = box.width > 0 ? (event.clientX - box.left) / box.width : 0
    const minutes =
      range.from + Math.floor((ratio * length) / SLOT_MINUTES) * SLOT_MINUTES
    return Math.min(Math.max(minutes, range.from), range.to - SLOT_MINUTES)
  }

  if (!people && !isLoading) {
    return (
      <p className="text-muted-foreground py-6 text-center text-sm">
        {t('no_data.string')}
      </p>
    )
  }

  return (
    <div className="bg-card overflow-hidden rounded-xl border [--name-w:6.5rem] sm:[--name-w:9.5rem]">
      <div className="flex items-center gap-1 border-b px-2 py-1">
        <p aria-live="polite" className="mr-auto px-1 text-sm font-semibold">
          <span className="inline-block first-letter:uppercase">
            {new Intl.DateTimeFormat(locale, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            }).format(dayDate)}
          </span>
        </p>
        {!isEventDay && (
          <Button type="button" variant="ghost" size="sm" onClick={onEventDay}>
            {t('back_to_event.string')}
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('previous_day.string')}
          onClick={onPreviousDay}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('next_day.string')}
          onClick={onNextDay}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>

      <div className="max-h-60 overflow-y-auto">
        <div className="relative">
          <div
            aria-hidden="true"
            className="bg-card text-muted-foreground sticky top-0 z-20 h-6 border-b pl-(--name-w) text-[11px]"
          >
            <div className="relative h-full">
              {hours.map((hour, index) =>
                // The last hour is too narrow for its label.
                index % labelStep === 0 && index < hours.length - 1 ? (
                  <span
                    key={hour}
                    className="absolute inset-y-0 flex items-center pl-1 whitespace-nowrap"
                    style={{ left: `${(index / hours.length) * 100}%` }}
                  >
                    {formatHourLabel(hour, locale)}
                  </span>
                ) : null
              )}
            </div>
          </div>

          <ul>
            {rows.map(({ member, isUnknown, isPending, bars }) => (
              <li
                key={member.email}
                className="flex h-10 border-b last:border-b-0"
              >
                <div className="flex w-(--name-w) shrink-0 flex-col justify-center border-r px-2 sm:px-3">
                  <span className="truncate text-xs font-medium">
                    {member.name || member.email}
                  </span>
                  {isUnknown ? (
                    <span className="text-muted-foreground truncate text-[11px]">
                      {t('legend_unknown.string')}
                    </span>
                  ) : (
                    member.name &&
                    member.name !== member.email && (
                      <span className="text-muted-foreground truncate text-[11px]">
                        {member.email}
                      </span>
                    )
                  )}
                  {!isUnknown && !isPending && (
                    <span className="sr-only">
                      {bars
                        .map(
                          ({ span, tentative }) =>
                            `${tentative ? t('legend_tentative.string') : t('legend_busy.string')} ${formatSpan(span)}`
                        )
                        .join(', ') || t('legend_free.string')}
                    </span>
                  )}
                </div>
                <div aria-hidden="true" className="relative min-w-0 flex-1">
                  {closed.map((span) => (
                    <div
                      key={span.from}
                      className="bg-muted absolute inset-y-0"
                      style={place(span)}
                    />
                  ))}
                  {hours.slice(1).map((hour, index) => (
                    <div
                      key={hour}
                      className="border-border/60 absolute inset-y-0 border-l"
                      style={{ left: `${((index + 1) / hours.length) * 100}%` }}
                    />
                  ))}
                  {isUnknown && (
                    <div className={cn('absolute inset-0', HATCH)} />
                  )}
                  {isPending && (
                    <Skeleton className="absolute inset-x-2 inset-y-2.5" />
                  )}
                  {bars
                    .filter((bar) => isVisible(bar.span))
                    .map(({ span, tentative }) => (
                      <div
                        key={`${span.from}-${span.to}-${tentative}`}
                        data-testid={
                          tentative ? 'free-busy-tentative' : 'free-busy-busy'
                        }
                        className={cn(
                          'absolute inset-y-2 rounded-sm',
                          tentative ? TENTATIVE : BUSY
                        )}
                        style={place(span)}
                      />
                    ))}
                </div>
              </li>
            ))}
          </ul>

          {/* Pointer shortcut: the date fields and the proposed time do the
              same from the keyboard. */}
          <div
            aria-hidden="true"
            data-testid="free-busy-grid"
            className={cn(
              'absolute top-6 right-0 bottom-0 left-(--name-w) z-10 overflow-hidden',
              onPick && 'cursor-pointer'
            )}
            onMouseMove={
              onPick ? (event) => setHovered(minutesAt(event)) : undefined
            }
            onMouseLeave={() => setHovered(null)}
            onClick={
              onPick
                ? (event) => {
                    setHovered(null)
                    onPick(dayKeyToDate(day, minutesAt(event)))
                  }
                : undefined
            }
          >
            {eventSpan && (
              <div
                data-testid="free-busy-event"
                className={cn(
                  'absolute inset-y-0.5 rounded-md border-2',
                  hasConflict
                    ? 'border-warning bg-warning/15'
                    : 'border-primary bg-primary/10'
                )}
                style={place(eventSpan)}
              />
            )}
            {onPick && hovered !== null && (
              <div
                className="border-primary absolute inset-y-0.5 rounded-md border-2 border-dashed"
                style={place({ from: hovered, to: hovered + durationMinutes })}
              >
                <span
                  className={cn(
                    'bg-primary text-primary-foreground absolute top-0 rounded-sm px-1 text-[11px] whitespace-nowrap',
                    hovered - range.from > length / 2 ? 'right-0' : 'left-0'
                  )}
                >
                  {formatTime(hovered)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-3 py-1.5 text-xs">
        <LegendItem className={BUSY} label={t('legend_busy.string')} />
        {hasTentative && (
          <LegendItem
            className={TENTATIVE}
            label={t('legend_tentative.string')}
          />
        )}
        {hasUnknown && (
          <LegendItem className={HATCH} label={t('legend_unknown.string')} />
        )}
        {onPick && (
          <span className="hidden sm:ml-auto sm:inline">
            {t('pick_hint.string')}
          </span>
        )}
      </div>
    </div>
  )
}

export default memo(TimelineFreeBusy)
