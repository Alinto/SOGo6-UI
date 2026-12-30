'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import Spinner from '@/components/ui/spinner'
import {
  useCreateCalendarEventMutation,
  type Calendar,
} from '@/features/calendars'
import { CALENDAR_EVENT_TITLE_MAX_LENGTH } from '@/features/calendars/calendar-constants'
import { isWholeDaySelection } from '@/features/calendars/utils/all-day-range'
import { formatEventDateLabel } from '@/features/calendars/utils/format-event-range'
import { isCalendarWritable } from '@/features/calendars/utils/is-calendar-writable'
import {
  fromWallClock,
  localDateToAllDayIso,
} from '@/features/calendars/utils/timezone-wall-clock'
import { format } from 'date-fns'
import { CalendarDays, Clock, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { memo, useId, useState, type FormEvent } from 'react'
import { CalendarSelectItems } from './calendar-select-items'

const RANGE_DASH = '–'

export interface QuickCreateDraft {
  title: string
  start: Date
  end: Date
  calendarKey: string
}

interface QuickCreateProps {
  start: Date
  end: Date
  calendarKey: string
  calendars: Calendar[]
  /** Timezone the grid is shown in: the slot is a wall-clock time of it. */
  timeZone: string
  onBoundsChange: (start: Date, end: Date) => void
  onDirtyChange: (dirty: boolean) => void
  onMoreOptions: (draft: QuickCreateDraft) => void
  onCreated: () => void
  onClose: () => void
}

/** `day` at the time of an `<input type="time">`; null while it is incomplete. */
function atTime(day: Date, value: string): Date | null {
  const [hours, minutes] = value.split(':').map(Number)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    hours,
    minutes
  )
}

/** Small creation card opened from the grid: title, time and calendar. */
function QuickCreate({
  start,
  end,
  calendarKey: initialCalendarKey,
  calendars,
  timeZone,
  onBoundsChange,
  onDirtyChange,
  onMoreOptions,
  onCreated,
  onClose,
}: QuickCreateProps) {
  const t = useTranslations('CALENDARS')
  const locale = useLocale()
  const id = useId()
  const [title, setTitle] = useState('')
  const [calendarKey, setCalendarKey] = useState(initialCalendarKey)
  const [titleMissing, setTitleMissing] = useState(false)
  const [createEvent, { isLoading }] = useCreateCalendarEventMutation()

  const allDay = isWholeDaySelection(start, end)
  const endsBeforeStart = end <= start
  const writableCalendars = calendars.filter(isCalendarWritable)

  const handleStartChange = (value: string) => {
    const next = atTime(start, value)
    // Moving the start keeps the duration, as in the full form.
    if (next) {
      onBoundsChange(
        next,
        new Date(next.getTime() + (end.getTime() - start.getTime()))
      )
    }
  }

  const handleEndChange = (value: string) => {
    const next = atTime(start, value)
    if (next) onBoundsChange(start, next)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) {
      setTitleMissing(true)
      return
    }
    if (endsBeforeStart) return
    try {
      await createEvent({
        calendarKey,
        body: {
          title: trimmed,
          date_start: allDay
            ? localDateToAllDayIso(start)
            : fromWallClock(start, timeZone).toISOString(),
          date_end: allDay
            ? localDateToAllDayIso(end)
            : fromWallClock(end, timeZone).toISOString(),
          all_day: allDay,
          timezone: timeZone,
          visibility: 'public',
          show_as: 'busy',
          status: 'confirmed',
        },
      }).unwrap()
      onCreated()
    } catch {
      // Notifications are handled by RTK Query onQueryStarted.
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col">
      <div className="flex items-start gap-2 p-4 pb-3">
        <div className="min-w-0 flex-1">
          <Input
            autoFocus
            value={title}
            maxLength={CALENDAR_EVENT_TITLE_MAX_LENGTH}
            onChange={(event) => {
              setTitle(event.target.value)
              setTitleMissing(false)
              onDirtyChange(event.target.value.trim() !== '')
            }}
            aria-label={t('eventForm.title.label.string')}
            aria-invalid={titleMissing}
            aria-describedby={titleMissing ? `${id}-title-error` : undefined}
            placeholder={t('quickCreate.titlePlaceholder.string')}
            className="h-11 text-base font-medium"
          />
          {titleMissing && (
            <p
              id={`${id}-title-error`}
              role="alert"
              className="text-destructive mt-1 text-xs"
            >
              {t('eventForm.errors.title_required.string')}
            </p>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-muted-foreground size-8 shrink-0"
          onClick={onClose}
          aria-label={t('common.close.string')}
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="flex flex-col gap-3 px-4 pb-4">
        <div className="flex items-start gap-3">
          <Clock
            aria-hidden="true"
            className="text-muted-foreground mt-0.5 size-4 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm">
              {formatEventDateLabel(start, end, allDay, locale)}
            </p>
            {allDay ? (
              <p className="text-muted-foreground text-xs">
                {t('eventForm.allDay.label.string')}
              </p>
            ) : (
              <div className="mt-2 flex items-center gap-2">
                <Input
                  type="time"
                  required
                  step={300}
                  value={format(start, 'HH:mm')}
                  onChange={(event) => handleStartChange(event.target.value)}
                  aria-label={t('eventForm.startTime.label.string')}
                  className="h-9 w-fit"
                />
                <span aria-hidden="true" className="text-muted-foreground">
                  {RANGE_DASH}
                </span>
                <Input
                  type="time"
                  required
                  step={300}
                  value={format(end, 'HH:mm')}
                  onChange={(event) => handleEndChange(event.target.value)}
                  aria-label={t('eventForm.endTime.label.string')}
                  aria-invalid={endsBeforeStart}
                  className="h-9 w-fit"
                />
              </div>
            )}
            {!allDay && endsBeforeStart && (
              <p role="alert" className="text-destructive mt-1 text-xs">
                {t('eventForm.errors.end_after_start.string')}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <CalendarDays
            aria-hidden="true"
            className="text-muted-foreground size-4 shrink-0"
          />
          <Select value={calendarKey} onValueChange={setCalendarKey}>
            <SelectTrigger
              className="h-9 flex-1"
              aria-label={t('eventForm.calendar.label.string')}
            >
              <SelectValue
                placeholder={t('eventForm.calendar.placeholder.string')}
              />
            </SelectTrigger>
            <SelectContent>
              <CalendarSelectItems calendars={writableCalendars} />
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-muted/40 flex items-center justify-between gap-2 border-t px-4 py-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onMoreOptions({ title, start, end, calendarKey })}
        >
          {t('quickCreate.moreOptions.string')}
        </Button>
        <Button type="submit" size="sm" disabled={isLoading || !calendarKey}>
          {isLoading && <Spinner size="xs" />}
          {t('quickCreate.save.string')}
        </Button>
      </div>
    </form>
  )
}

export default memo(QuickCreate)
