'use client'

import AddButton from '@/components/add-button'
import { Button } from '@/components/ui/button'
import DateTimePicker from '@/components/ui/dates/date-time-picker'
import { TimezoneSelect } from '@/components/ui/dates/timezones'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  useCreateCalendarEventMutation,
  useUpdateCalendarEventMutation,
  type Calendar,
  type CalendarEvent,
  type CalendarEventCreateBody,
} from '@/features/calendars'
import { useProfile } from '@/features/user-profile'
import { useIsOtherOwner } from '@/hooks/use-is-other-owner'
import { useLatest } from '@/hooks/use-latest'
import { useListFocus } from '@/hooks/use-list-focus'
import { useAppSelector } from '@/lib/redux/hooks'
import { cn } from '@/lib/utils'
import { formDialogFooterClassName } from '@/lib/utils/form-dialog-layout'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Lock, MapPin, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  useFieldArray,
  useForm,
  useWatch,
  type Resolver,
} from 'react-hook-form'
import * as z from 'zod'
import {
  CALENDAR_EVENT_DESCRIPTION_MAX_LENGTH,
  CALENDAR_EVENT_LOCATION_MAX_LENGTH,
  CALENDAR_EVENT_TITLE_MAX_LENGTH,
} from '../calendar-constants'
import {
  DEFAULT_CALENDAR_COLOR,
  type AttendeeInputItem,
  type CalendarEventUpdateBody,
  type EventAttendee,
  type EventRecurrence,
  type EventReminder,
  type ResourceBookingError,
} from '../calendars-types'
import { useCalendarLabelOptions } from '../hooks/use-calendar-label-options'
import {
  exclusiveToInclusiveDay,
  inclusiveToExclusiveDay,
} from '../utils/all-day-range'
import { getEventPermissions } from '../utils/event-permissions'
import { isCalendarWritable } from '../utils/is-calendar-writable'
import { recurrenceScopeToMutationFields } from '../utils/recurrence-scope-mutation'
import {
  isResourceAttendee,
  parseResourceBookingError,
} from '../utils/resource-booking'
import {
  allDayToLocalDate,
  fromWallClock,
  toWallClock,
} from '../utils/timezone-wall-clock'
import EventAvailability from './event-availability'
import AttendeeInput from './event-form/attendee-input'
import ResourceInput from './event-form/resource-input'
import EventLabelPicker from './labels/event-label-picker'
import {
  eventNeedsRecurrenceScope,
  RecurrenceScopeDialog,
  type RecurrenceScope,
} from './recurrence-scope-dialog'
import {
  RecurrenceSelector,
  type RecurrenceRuleValue,
} from './recurrence-selector'
import ResourceConflictDialog from './resource-conflict-dialog'

const recurrenceFrequencies = [
  'daily',
  'weekly',
  'monthly',
  'yearly',
] as const satisfies readonly RecurrenceRuleValue['frequency'][]

const eventFormFieldsSchema = z.object({
  calendar_key: z.string().min(1),
  title: z.string().min(1).max(CALENDAR_EVENT_TITLE_MAX_LENGTH),
  start: z.string(),
  end: z.string(),
  all_day: z.boolean(),
  timezone: z.string().default('UTC'),
  description: z.string().max(CALENDAR_EVENT_DESCRIPTION_MAX_LENGTH).optional(),
  location: z.string().max(CALENDAR_EVENT_LOCATION_MAX_LENGTH).optional(),
  visibility: z.enum(['public', 'private', 'confidential']),
  show_as: z.enum(['busy', 'free', 'out-of-office', 'tentative']),
  status: z.enum(['confirmed', 'tentative', 'cancelled']).default('confirmed'),
  url: z.string().url().optional().or(z.literal('')),
  categories: z.array(z.string()).default([]),
  reminders: z
    .array(
      z.object({
        method: z.enum(['email', 'popup']),
        minutes_before: z.number().min(0).default(15),
      })
    )
    .default([]),
  attendees: z
    .array(
      z.object({
        email: z.string().email().or(z.literal('')),
        name: z.string().optional(),
        status: z
          .enum([
            'needs-action',
            'accepted',
            'declined',
            'tentative',
            'delegated',
          ])
          .optional(),
        role: z
          .enum(['required', 'optional', 'chair', 'non-participant'])
          .optional(),
        rsvp: z.boolean().optional(),
        cutype: z
          .enum(['individual', 'group', 'resource', 'room', 'unknown'])
          .optional(),
      })
    )
    .default([]),
  recurrence_rule: z
    .object({
      frequency: z.enum(recurrenceFrequencies),
      interval: z.number().min(1).default(1),
      until: z.string().optional(),
      count: z.number().min(1).optional(),
      by_day: z.array(z.string()).optional(),
      by_month_day: z.array(z.number()).optional(),
      week_start: z.string().default('MO'),
    })
    .nullable()
    .default(null),
})

type EventFormTranslator = (key: string) => string

function parseEventFormBound(value: string, allDay: boolean): Date | null {
  if (!value) return null
  const parsed = new Date(allDay ? `${value.slice(0, 10)}T00:00:00` : value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function createEventFormSchema(t: EventFormTranslator) {
  return eventFormFieldsSchema
    .extend({
      title: z
        .string()
        .trim()
        .min(1, t('eventForm.errors.title_required.string'))
        .max(CALENDAR_EVENT_TITLE_MAX_LENGTH),
      url: z
        .string()
        .url(t('eventForm.errors.url_invalid.string'))
        .optional()
        .or(z.literal('')),
    })
    .superRefine((values, ctx) => {
      if (values.recurrence_rule?.until === '') {
        ctx.addIssue({
          code: 'custom',
          message: t('eventForm.errors.recurrence_until_required.string'),
          path: ['recurrence_rule'],
        })
      }
      const start = parseEventFormBound(values.start, values.all_day)
      const end = parseEventFormBound(values.end, values.all_day)
      if (!start || !end) return
      // All-day end is the inclusive last day: it may equal the start.
      // A timed event must last: an end equal to the start is refused.
      if (values.all_day ? end < start : end <= start) {
        ctx.addIssue({
          code: 'custom',
          message: values.all_day
            ? t('eventForm.errors.date_order.string')
            : t('eventForm.errors.end_after_start.string'),
          path: ['end'],
        })
      }
    })
}

export type EventFormProps = {
  calendarKey: string
  calendars?: Calendar[]
  start?: Date
  end?: Date
  event?: CalendarEvent | null
  /** New event from a whole-day selection (month cell, all-day row). */
  allDay?: boolean
  onCancel: () => void
  /** Title already typed for a new event. */
  initialTitle?: string
  /** Timezone `start` and `end` are given in, for a new event. */
  timeZone?: string
  /** Tells whether the form holds unsaved input. */
  onDirtyChange?: (dirty: boolean) => void
  /** Called with the saved event after an update (its key changes when it moved calendar). */
  onUpdated?: (event: CalendarEvent) => void
}

type EventFormValues = z.infer<typeof eventFormFieldsSchema>

// format Date to match input value (the input value should be in the user's local timezone)
// not allDay : type="datetime-local" value format YYYY-MM-DDTHH:mm, e.g. "2024-07-01T14:30"
// allDay : type="date" value format yyyy-mm-dd, e.g. "2024-07-01"
function formatInputDate(date: Date, allDay: boolean): string {
  const pad = (n: number) => String(n).padStart(2, '0')

  const datePart = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

  return allDay
    ? datePart
    : `${datePart}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const normalizeInputValue = (value: string, allDay: boolean) =>
  allDay ? value.slice(0, 10) : value.length === 10 ? `${value}T00:00` : value

/**
 * All-day bounds are UTC midnights; timed values are wall-clock times read
 * in the timezone chosen in the form.
 */
const toIsoDate = (value: string, allDay: boolean, timeZone: string) =>
  allDay
    ? `${value.slice(0, 10)}T00:00:00.000Z`
    : fromWallClock(new Date(value), timeZone).toISOString()

/** Invalid for screen readers only: these fields never showed their error. */
const plainWhenInvalid =
  'aria-invalid:border-input aria-invalid:focus-visible:ring-ring'

const DEFAULT_START_TIME = '09:00'
const DEFAULT_END_TIME = '10:00'

/** Time part (`HH:mm`) of a datetime input value, if it has one. */
const timePart = (value: string) =>
  value.length > 10 ? value.slice(11, 16) : null

/** Back from all-day: put the remembered (or default) times on the dates. */
function restoreTimedBounds(
  start: string,
  end: string,
  times: { start: string; end: string } | null
): { start: string; end: string } {
  const startValue = `${start.slice(0, 10)}T${times?.start ?? DEFAULT_START_TIME}`
  let endValue = `${end.slice(0, 10)}T${times?.end ?? DEFAULT_END_TIME}`
  if (new Date(endValue) <= new Date(startValue)) {
    endValue = formatInputDate(
      new Date(new Date(startValue).getTime() + 60 * 60 * 1000),
      false
    )
  }
  return { start: startValue, end: endValue }
}

/** Form input value for a stored bound, in the form timezone. */
function formatEventBound(
  iso: string,
  allDay: boolean,
  timeZone: string
): string {
  return formatInputDate(
    allDay ? allDayToLocalDate(iso) : toWallClock(iso, timeZone),
    allDay
  )
}

const sameRecurrence = (
  a: EventFormValues['recurrence_rule'],
  b: EventFormValues['recurrence_rule']
) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

const normalizeReminderMethod = (method: string): EventReminder['method'] =>
  method === 'notification' ? 'popup' : (method as EventReminder['method'])

function recurrenceToFormRule(
  recurrence: EventRecurrence | null | undefined
): EventFormValues['recurrence_rule'] {
  if (!recurrence) return null
  return {
    frequency: recurrence.frequency,
    interval: recurrence.interval ?? 1,
    until: recurrence.until ?? undefined,
    count: recurrence.count ?? undefined,
    by_day: recurrence.by_day ?? undefined,
    by_month_day: recurrence.by_month_day ?? undefined,
    week_start: 'MO',
  }
}

function calendarRowKey(cal: Calendar): string {
  return (cal.key ?? cal.id ?? '').trim()
}

function calendarMatchesRaw(cal: Calendar, raw: string): boolean {
  const row = calendarRowKey(cal)
  const v = raw.trim()
  if (!row || !v) return false
  return row === v || cal.key === v || cal.id === v
}

/** Value that matches SelectItem values so Radix shows the correct calendar label. */
function resolveCalendarKeyForForm(
  calendars: Calendar[] | undefined,
  event: CalendarEvent | null | undefined,
  fallbackCalendarKey: string
): string {
  const candidates: string[] = []
  const push = (x: string | null | undefined) => {
    const s = typeof x === 'string' ? x.trim() : ''
    if (s.length > 0 && !candidates.includes(s)) candidates.push(s)
  }
  push(event?.calendar_id ?? undefined)
  push(event?.calendar_key ?? undefined)
  push(fallbackCalendarKey)

  if (!calendars?.length) {
    return candidates[0] ?? ''
  }

  for (const raw of candidates) {
    const match = calendars.find((cal) => calendarMatchesRaw(cal, raw))
    if (match) return calendarRowKey(match)
  }

  return candidates[0] ?? ''
}

export function EventForm({
  calendarKey,
  calendars,
  start,
  end,
  event,
  allDay: allDayProp,
  initialTitle,
  timeZone,
  onDirtyChange,
  onCancel,
  onUpdated,
}: EventFormProps) {
  const t = useTranslations('CALENDARS')
  const formId = useId()
  const reminderListRef = useListFocus<HTMLDivElement>()
  const isOtherOwner = useIsOtherOwner()
  const currentUserEmail = useAppSelector((state) => state.auth.user?.email)
  const [createCalendarEvent, createState] = useCreateCalendarEventMutation()
  const [updateCalendarEvent, updateState] = useUpdateCalendarEventMutation()
  const eventKey = event?.key ?? event?.id ?? event?.uid
  const isEditing = Boolean(eventKey)
  const isSubmitting = createState.isLoading || updateState.isLoading
  const isAllDay = event?.all_day ?? allDayProp ?? false
  const startDate = event
    ? new Date(event.date_start ?? start ?? new Date())
    : (start ?? new Date())
  // A new event with no end lasts one hour: an end equal to the start is
  // refused for timed events.
  const endDate = event
    ? new Date(event.date_end ?? end ?? startDate)
    : (end ?? new Date(startDate.getTime() + 60 * 60 * 1000))
  const { labels: preferenceLabels } = useCalendarLabelOptions()
  const [scopeDialogOpen, setScopeDialogOpen] = useState(false)
  const [pendingFormValues, setPendingFormValues] =
    useState<EventFormValues | null>(null)
  // Not every field shows its own error: say why nothing was saved.
  const [hasInvalidSubmit, setHasInvalidSubmit] = useState(false)
  // A resource refused the slot: kept to save again with force.
  const [bookingRefusal, setBookingRefusal] = useState<{
    values: EventFormValues
    recurrenceScope?: RecurrenceScope
    error: ResourceBookingError
  } | null>(null)
  const { hasResources } = useProfile()

  const schema = useMemo(() => createEventFormSchema(t), [t])

  const resolvedCalendarKey = useMemo(
    () => resolveCalendarKeyForForm(calendars, event ?? null, calendarKey),
    [calendars, calendarKey, event]
  )

  const calendarsForSelect = useMemo(() => {
    if (!calendars?.length) return calendars
    const resolved = resolvedCalendarKey
    const idx = calendars.findIndex((cal) => calendarRowKey(cal) === resolved)
    if (idx <= 0) return calendars
    const next = [...calendars]
    const [active] = next.splice(idx, 1)
    return [active, ...next]
  }, [calendars, resolvedCalendarKey])

  const currentCalendar = useMemo(
    () => calendars?.find((cal) => calendarRowKey(cal) === resolvedCalendarKey),
    [calendars, resolvedCalendarKey]
  )

  // Moving needs the delete right on the event's current calendar, and to
  // see the whole event (the backend refuses to copy hidden details).
  const currentPermissions =
    isEditing && event && currentCalendar
      ? getEventPermissions(event, currentCalendar)
      : null
  const canMoveEvent =
    !!currentPermissions?.canDelete && currentPermissions.canViewDetails

  // Only the organizer's event may change owner: a received invitation stays
  // with the person invited (the backend refuses that move).
  const organizerEmail = event?.organizer?.email?.trim().toLowerCase()
  const organizesEvent =
    !organizerEmail ||
    organizerEmail === currentUserEmail?.trim().toLowerCase() ||
    organizerEmail === currentCalendar?.owner?.trim().toLowerCase()

  const initialTimezone =
    event?.timezone ??
    timeZone ??
    Intl.DateTimeFormat().resolvedOptions().timeZone
  const initialRecurrence = useMemo(
    () =>
      recurrenceToFormRule(event?.recurrence ?? event?.recurrence_rule ?? null),
    [event]
  )

  const initialStart = event?.date_start
    ? formatEventBound(event.date_start, isAllDay, initialTimezone)
    : formatInputDate(startDate, isAllDay)
  const storedEnd = event?.date_end
    ? formatEventBound(event.date_end, isAllDay, initialTimezone)
    : formatInputDate(endDate, isAllDay)
  // Stored and selected all-day ends are exclusive; the form shows the last day.
  const initialEnd = isAllDay
    ? exclusiveToInclusiveDay(initialStart, storedEnd)
    : storedEnd

  const form = useForm<EventFormValues>({
    resolver: zodResolver(schema) as Resolver<EventFormValues>,
    defaultValues: {
      calendar_key: resolvedCalendarKey,
      title: event?.title ?? initialTitle ?? '',
      start: initialStart,
      end: initialEnd,
      all_day: isAllDay,
      timezone: initialTimezone,
      description: event?.description ?? '',
      location: event?.location ?? '',
      visibility: event?.visibility ?? 'public',
      show_as: event?.show_as ?? 'busy',
      status: event?.status ?? 'confirmed',
      url: event?.url ?? '',
      categories: event?.categories ?? [],
      reminders:
        event?.reminders?.map((reminder) => ({
          method: normalizeReminderMethod(reminder.method),
          minutes_before: reminder.minutes_before,
        })) ?? [],
      attendees:
        event?.attendees?.map((attendee) => ({
          email: attendee.email,
          name: attendee.name || undefined,
          status: attendee.status,
          role: attendee.role,
          rsvp: attendee.rsvp,
          cutype: attendee.cutype,
        })) ?? [],
      recurrence_rule: initialRecurrence,
    },
  })

  useEffect(() => {
    if (isEditing || !calendars?.length) return
    const current = form.getValues('calendar_key')
    const currentCal = calendars.find((cal) => calendarRowKey(cal) === current)
    if (!isCalendarWritable(currentCal)) {
      const firstWritable = calendars.find(isCalendarWritable)
      if (firstWritable) {
        form.setValue('calendar_key', calendarRowKey(firstWritable))
      }
    }
  }, [calendars, form, isEditing])

  const {
    fields: reminderFields,
    append: appendReminder,
    remove: removeReminder,
  } = useFieldArray({ control: form.control, name: 'reminders' })

  // Do not pass defaultValue here. Before the form is mounted, useWatch
  // returns that fallback instead of the event's attendees, so the field
  // looks empty and a later add replaces the whole list.
  const rawAttendees = useWatch({
    control: form.control,
    name: 'attendees',
  }) as EventAttendee[] | undefined
  // Stable empty list: a new [] each render would recompute the memos below.
  const watchedAttendees = useMemo(() => rawAttendees ?? [], [rawAttendees])
  // Resources are attendees too (booked by the server), edited apart.
  const personAttendees = useMemo(
    () => watchedAttendees.filter((a) => !isResourceAttendee(a)),
    [watchedAttendees]
  )
  const resourceAttendees = useMemo(
    () => watchedAttendees.filter(isResourceAttendee),
    [watchedAttendees]
  )
  const showResources = hasResources || resourceAttendees.length > 0

  const setPersonAttendees = (people: AttendeeInputItem[]) => {
    const resourceEmails = new Set(
      resourceAttendees.map((r) => r.email.toLowerCase())
    )
    form.setValue(
      'attendees',
      [
        ...people.filter((p) => !resourceEmails.has(p.email.toLowerCase())),
        ...resourceAttendees,
      ],
      { shouldDirty: true }
    )
  }

  const setResourceAttendees = (resources: EventAttendee[]) => {
    form.setValue('attendees', [...personAttendees, ...resources], {
      shouldDirty: true,
    })
  }

  const ownerOf = useCallback(
    (cal: Calendar | undefined) =>
      cal?.owner && isOtherOwner(cal.owner) ? cal.owner : '',
    [isOtherOwner]
  )

  /**
   * Creating: the calendars the user can create in. Editing: the current
   * calendar, plus the move targets when the event can move. A received
   * invitation only moves between calendars of the same owner.
   */
  const selectableCalendars = useMemo(() => {
    const ordered = calendarsForSelect ?? calendars
    if (!isEditing) return ordered?.filter(isCalendarWritable)
    return ordered?.filter(
      (cal) =>
        calendarRowKey(cal) === resolvedCalendarKey ||
        (canMoveEvent &&
          isCalendarWritable(cal) &&
          (organizesEvent || ownerOf(cal) === ownerOf(currentCalendar)))
    )
  }, [
    calendarsForSelect,
    calendars,
    isEditing,
    ownerOf,
    resolvedCalendarKey,
    canMoveEvent,
    organizesEvent,
    currentCalendar,
  ])

  const watchedStart = useWatch({ control: form.control, name: 'start' })
  const watchedEnd = useWatch({ control: form.control, name: 'end' })

  const allDay = form.watch('all_day')
  const watchedTimezone = form.watch('timezone')

  const attendeesForAvailability = useMemo(
    () =>
      (watchedAttendees ?? []).map((a) => ({
        name: a.name || a.email,
        email: a.email,
      })),
    [watchedAttendees]
  )
  // Bounds of the event as instants, when they make a valid period.
  const eventPeriod = useMemo(() => {
    const start = parseEventFormBound(watchedStart, allDay)
    const end = parseEventFormBound(
      allDay && watchedEnd ? inclusiveToExclusiveDay(watchedEnd) : watchedEnd,
      allDay
    )
    if (!start || !end || end <= start) return null
    return {
      start: fromWallClock(start, watchedTimezone),
      end: fromWallClock(end, watchedTimezone),
    }
  }, [allDay, watchedEnd, watchedStart, watchedTimezone])
  const isDirty = form.formState.isDirty
  const onDirtyChangeRef = useLatest(onDirtyChange)
  useEffect(() => {
    onDirtyChangeRef.current?.(isDirty)
  }, [isDirty, onDirtyChangeRef])
  const hasErrors = Object.keys(form.formState.errors).length > 0
  // Recurrence weekdays follow the start shown in the form, not the stored one.
  const recurrenceStart = useMemo(() => {
    const parsed = parseEventFormBound(watchedStart, allDay)
    return parsed ?? startDate
    // startDate is only the fallback for an empty field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedStart, allDay])
  const watchedCalendarKey = form.watch('calendar_key')

  // What moving to the chosen calendar does, told under the field.
  const moveTarget =
    isEditing && watchedCalendarKey !== resolvedCalendarKey
      ? selectableCalendars?.find(
          (cal) => calendarRowKey(cal) === watchedCalendarKey
        )
      : undefined
  const moveNewOwner =
    moveTarget && ownerOf(moveTarget) !== ownerOf(currentCalendar)
      ? ownerOf(moveTarget) || currentUserEmail || ''
      : null

  const prevStartRef = useRef<string>(watchedStart)
  // Times typed before switching to all-day, put back when switching off.
  const timedBoundsRef = useRef<{ start: string; end: string } | null>(null)

  /** Moves a timed event to a wall-clock time, with the same duration. */
  const moveTo = useCallback(
    (start: Date) => {
      const { start: oldStart, end: oldEnd } = form.getValues()
      const duration = new Date(oldEnd).getTime() - new Date(oldStart).getTime()
      const value = formatInputDate(start, false)
      // The end is set here: the effect below must not shift it again.
      prevStartRef.current = value
      form.setValue('start', value, { shouldDirty: true })
      form.setValue(
        'end',
        formatInputDate(new Date(start.getTime() + duration), false),
        { shouldDirty: true }
      )
    },
    [form]
  )

  useEffect(() => {
    if (!resolvedCalendarKey) return
    const current = form.getValues('calendar_key')
    if (current === resolvedCalendarKey) return
    form.setValue('calendar_key', resolvedCalendarKey)
  }, [resolvedCalendarKey, form])

  useEffect(() => {
    // When start date changes, update end date to keep the same duration
    // (only if both dates are valid and start actually changed)
    const currentStart = watchedStart
    const prevStart = prevStartRef.current

    if (currentStart && prevStart && currentStart !== prevStart && watchedEnd) {
      // Values may still be in the other format right after the all-day
      // toggle (date vs date-time): normalize before parsing.
      const parseLocalDateTime = (value: string) => {
        const normalized = normalizeInputValue(value, allDay)
        return new Date(allDay ? `${normalized}T00:00:00` : `${normalized}:00`)
      }

      const oldStartDate = parseLocalDateTime(prevStart)
      const newStartDate = parseLocalDateTime(currentStart)
      const endDate = parseLocalDateTime(watchedEnd)
      if (
        [oldStartDate, newStartDate, endDate].some((d) =>
          Number.isNaN(d.getTime())
        )
      ) {
        prevStartRef.current = currentStart
        return
      }

      // Calculate the duration between old start and end
      const duration = endDate.getTime() - oldStartDate.getTime()

      // Apply the same duration to the new end date
      const newEndDate = new Date(newStartDate.getTime() + duration)
      form.setValue('end', formatInputDate(newEndDate, allDay), {
        shouldDirty: true,
      })
    }

    prevStartRef.current = currentStart
  }, [watchedStart, allDay, form, watchedEnd])

  const buildEventBody = (
    values: EventFormValues
  ): CalendarEventCreateBody => ({
    title: values.title,
    date_start: toIsoDate(values.start, values.all_day, values.timezone),
    date_end: values.all_day
      ? toIsoDate(inclusiveToExclusiveDay(values.end), true, values.timezone)
      : toIsoDate(values.end, false, values.timezone),
    all_day: values.all_day,
    timezone: values.timezone,
    description: values.description || undefined,
    location: values.location || undefined,
    visibility: values.visibility,
    show_as: values.show_as,
    status: values.status,
    url: values.url || undefined,
    categories: values.categories.length > 0 ? values.categories : undefined,
    reminders:
      values.reminders.length > 0
        ? values.reminders.map((reminder) => ({
            method: normalizeReminderMethod(reminder.method),
            minutes_before: reminder.minutes_before,
          }))
        : undefined,
    attendees:
      values.attendees.filter((attendee) => attendee.email.trim() !== '')
        .length > 0
        ? values.attendees
            .filter((attendee) => attendee.email.trim() !== '')
            .map((attendee) => ({
              email: attendee.email,
              ...(attendee.name ? { name: attendee.name } : {}),
              ...(attendee.status ? { status: attendee.status } : {}),
              ...(attendee.role ? { role: attendee.role } : {}),
              ...(attendee.rsvp !== undefined ? { rsvp: attendee.rsvp } : {}),
              ...(attendee.cutype ? { cutype: attendee.cutype } : {}),
            }))
        : undefined,
    recurrence_rule: values.recurrence_rule ?? undefined,
  })

  /**
   * PATCH keeps every key it does not receive: a cleared field must be sent
   * as null / [] to be cleared, and the recurrence rule only when edited
   * (the form does not hold every RRULE part, resending it would drop them).
   */
  const buildEventUpdateBody = (
    body: CalendarEventCreateBody,
    values: EventFormValues,
    recurrenceScope?: RecurrenceScope
  ): CalendarEventUpdateBody => {
    const { recurrence_rule, ...rest } = body
    const updateBody: CalendarEventUpdateBody = {
      ...rest,
      description: values.description || null,
      location: values.location || null,
      url: values.url || null,
      categories: rest.categories ?? [],
      reminders: rest.reminders ?? [],
      attendees: rest.attendees ?? [],
    }
    if (!sameRecurrence(values.recurrence_rule, initialRecurrence)) {
      updateBody.recurrence_rule = recurrence_rule ?? null
    }
    if (recurrenceScope === 'ALL' && event?.recurrence_id) {
      Object.assign(updateBody, seriesBoundsUpdate(body))
    }
    // Sent only on change: it moves the whole series (see handleSubmit).
    if (values.calendar_key !== resolvedCalendarKey) {
      updateBody.calendar_key = values.calendar_key
    }
    return updateBody
  }

  /**
   * The form shows the clicked occurrence, but an "all events" PATCH targets
   * the master: never write the occurrence dates on it, apply the shift.
   */
  const seriesBoundsUpdate = (
    body: CalendarEventCreateBody
  ): Pick<CalendarEventUpdateBody, 'date_start' | 'date_end'> => {
    const occurrenceStart = event?.date_start
    const seriesStart = event?.series_date_start
    const seriesEnd = event?.series_date_end
    const shift = (from?: string | null, to?: string) =>
      from && to ? new Date(to).getTime() - new Date(from).getTime() : 0
    const startShift = shift(occurrenceStart, body.date_start)
    const endShift = shift(event?.date_end, body.date_end)
    if (!seriesStart || !seriesEnd || (startShift === 0 && endShift === 0)) {
      return { date_start: undefined, date_end: undefined }
    }
    return {
      date_start: new Date(
        new Date(seriesStart).getTime() + startShift
      ).toISOString(),
      date_end: new Date(
        new Date(seriesEnd).getTime() + endShift
      ).toISOString(),
    }
  }

  /**
   * Only the calendar changed: send it alone. The backend then moves the
   * event without touching its content, so attendees get no new invitation.
   */
  const performMove = async (targetCalendarKey: string) => {
    if (!eventKey) return
    try {
      const updated = await updateCalendarEvent({
        eventKey,
        body: { calendar_key: targetCalendarKey },
      }).unwrap()
      if (updated) onUpdated?.(updated)
      onCancel()
    } catch {
      // Notifications are handled by RTK Query onQueryStarted.
    }
  }

  const performSubmit = async (
    values: EventFormValues,
    recurrenceScope?: RecurrenceScope,
    force = false
  ) => {
    const targetCalendarKey = values.calendar_key
    if (!targetCalendarKey) return

    const body = buildEventBody(values)
    if (force) body.force = true

    try {
      if (eventKey) {
        const updateBody = buildEventUpdateBody(body, values, recurrenceScope)
        if (recurrenceScope && eventNeedsRecurrenceScope(event)) {
          Object.assign(
            updateBody,
            recurrenceScopeToMutationFields(
              recurrenceScope,
              event?.recurrence_id
            )
          )
        }
        const updated = await updateCalendarEvent({
          eventKey,
          body: updateBody,
        }).unwrap()
        if (updated) onUpdated?.(updated)
      } else {
        await createCalendarEvent({
          calendarKey: targetCalendarKey,
          body,
        }).unwrap()
      }
      onCancel()
    } catch (rejection) {
      // A resource is already booked: nothing was saved, show the conflicts.
      // Other notifications are handled by RTK Query onQueryStarted.
      const bookingError = parseResourceBookingError(rejection)
      if (bookingError) {
        setBookingRefusal({ values, recurrenceScope, error: bookingError })
      }
    }
  }

  const handleForceBooking = async () => {
    const refusal = bookingRefusal
    setBookingRefusal(null)
    if (!refusal) return
    await performSubmit(refusal.values, refusal.recurrenceScope, true)
  }

  const handleSubmit = async (values: EventFormValues) => {
    setHasInvalidSubmit(false)
    const calendarChanged =
      isEditing && values.calendar_key !== resolvedCalendarKey
    const contentChanged = Object.keys(form.formState.dirtyFields).some(
      (name) => name !== 'calendar_key'
    )
    if (calendarChanged && !contentChanged) {
      await performMove(values.calendar_key)
      return
    }
    if (isEditing && eventNeedsRecurrenceScope(event)) {
      // The scope applies to the content; a new calendar moves the whole
      // series, which the dialog says.
      setPendingFormValues(values)
      setScopeDialogOpen(true)
      return
    }
    await performSubmit(values)
  }

  const handleScopeSelect = async (scope: RecurrenceScope) => {
    setScopeDialogOpen(false)
    const values = pendingFormValues
    setPendingFormValues(null)
    if (!values) return
    await performSubmit(values, scope)
  }

  const handleScopeCancel = () => {
    setScopeDialogOpen(false)
    setPendingFormValues(null)
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit, () =>
          setHasInvalidSubmit(true)
        )}
        className={cn('flex min-h-0 w-full flex-1 flex-col overflow-hidden')}
      >
        <div className="scrollbar-thin-gray grid min-h-0 flex-1 content-start overflow-y-auto lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="flex min-w-0 flex-col gap-5 px-6 py-5">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">
                    {t('eventForm.title.label.string')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('eventForm.title.placeholder.string')}
                      aria-required
                      autoFocus={!event}
                      className="focus-visible:border-primary h-12 rounded-none border-x-0 border-t-0 px-0 text-xl font-semibold shadow-none focus-visible:ring-0 md:text-xl"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <section className="bg-muted/40 flex flex-col gap-4 rounded-xl border p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="start"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {allDay
                          ? t('eventForm.startDate.label.string')
                          : t('eventForm.startTime.label.string')}
                      </FormLabel>
                      <FormControl>
                        <DateTimePicker
                          ref={field.ref}
                          mode={allDay ? 'date' : 'datetime'}
                          value={field.value}
                          onChange={field.onChange}
                          clearable={false}
                          aria-label={
                            allDay
                              ? t('eventForm.startDate.label.string')
                              : t('eventForm.startTime.label.string')
                          }
                          data-testid="event-form-start"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="end"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {allDay
                          ? t('eventForm.endDate.label.string')
                          : t('eventForm.endTime.label.string')}
                      </FormLabel>
                      <FormControl>
                        <DateTimePicker
                          ref={field.ref}
                          mode={allDay ? 'date' : 'datetime'}
                          value={field.value}
                          onChange={field.onChange}
                          clearable={false}
                          aria-label={
                            allDay
                              ? t('eventForm.endDate.label.string')
                              : t('eventForm.endTime.label.string')
                          }
                          data-testid="event-form-end"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <FormField
                  control={form.control}
                  name="all_day"
                  render={({ field }) => (
                    <FormItem
                      className={cn(
                        'flex flex-row-reverse items-center justify-end gap-2 space-y-0'
                      )}
                    >
                      <FormLabel>
                        {t('eventForm.allDay.label.string')}
                      </FormLabel>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={(checked) => {
                            const start = form.getValues('start')
                            const end = form.getValues('end')
                            // Set the dates first: the start effect reads the new
                            // all-day value and must see values in its format.
                            if (checked) {
                              const startTime = timePart(start)
                              const endTime = timePart(end)
                              timedBoundsRef.current =
                                startTime && endTime
                                  ? { start: startTime, end: endTime }
                                  : null
                              prevStartRef.current = normalizeInputValue(
                                start,
                                true
                              )
                              form.setValue(
                                'start',
                                normalizeInputValue(start, true)
                              )
                              form.setValue(
                                'end',
                                normalizeInputValue(end, true)
                              )
                            } else {
                              const restored = restoreTimedBounds(
                                start,
                                end,
                                timedBoundsRef.current
                              )
                              prevStartRef.current = restored.start
                              form.setValue('start', restored.start)
                              form.setValue('end', restored.end)
                            }
                            field.onChange(checked)
                          }}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="timezone"
                  render={({ field }) => (
                    <FormItem className="pb-2">
                      <FormLabel className="sr-only">
                        {t('eventForm.timezone.label.string')}
                      </FormLabel>
                      <FormControl>
                        <TimezoneSelect
                          value={field.value}
                          onValueChange={field.onChange}
                          aria-label={t('eventForm.timezone.label.string')}
                          className="text-muted-foreground h-9 text-xs"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="recurrence_rule"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <RecurrenceSelector
                        value={field.value ?? null}
                        onChange={field.onChange}
                        eventStart={recurrenceStart}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </section>
            {selectableCalendars && selectableCalendars.length > 0 ? (
              <FormField
                control={form.control}
                name="calendar_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('eventForm.calendar.label.string')}
                    </FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      // Editing: locked when there is nowhere to move the event.
                      disabled={isEditing && selectableCalendars.length <= 1}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue
                            placeholder={t(
                              'eventForm.calendar.placeholder.string'
                            )}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {selectableCalendars.map((cal) => {
                          const calKey = cal.key ?? cal.id ?? ''
                          if (!calKey) return null
                          const writable = isCalendarWritable(cal)
                          return (
                            <SelectItem
                              key={calKey}
                              value={calKey}
                              disabled={!writable}
                            >
                              <span
                                className={cn(
                                  'flex items-center gap-2',
                                  !writable && 'opacity-60'
                                )}
                              >
                                {!writable && (
                                  <Lock
                                    className="h-3 w-3 shrink-0"
                                    aria-label={t(
                                      'sidebar.readOnlyCalendar.string'
                                    )}
                                  />
                                )}
                                <span
                                  className={cn(
                                    'border-border h-3 w-3 shrink-0 rounded-full border'
                                  )}
                                  style={{
                                    backgroundColor:
                                      cal.color ?? DEFAULT_CALENDAR_COLOR,
                                  }}
                                />
                                {cal.name}
                              </span>
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>
                    {moveTarget ? (
                      <FormDescription>
                        {[
                          eventNeedsRecurrenceScope(event)
                            ? t('eventForm.calendar.moveSeries.string')
                            : null,
                          moveNewOwner !== null
                            ? t('eventForm.calendar.newOwner.string', {
                                owner: moveNewOwner,
                              })
                            : null,
                          moveNewOwner !== null && watchedAttendees.length > 0
                            ? t('eventForm.calendar.attendeesNotified.string')
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      </FormDescription>
                    ) : null}
                  </FormItem>
                )}
              />
            ) : null}
            {/* Attendees + free/busy */}
            <FormItem>
              <FormLabel>{t('eventForm.attendees.title.string')}</FormLabel>
              <FormControl>
                <AttendeeInput
                  value={personAttendees}
                  onChange={setPersonAttendees}
                  disabled={isSubmitting}
                />
              </FormControl>
              {showResources && (
                <div className="flex flex-col gap-2 pt-3">
                  <p className="text-sm leading-none font-medium">
                    {t('eventForm.resources.title.string')}
                  </p>
                  <ResourceInput
                    value={resourceAttendees}
                    onChange={setResourceAttendees}
                    disabled={isSubmitting}
                  />
                </div>
              )}
              {attendeesForAvailability.length > 0 && eventPeriod && (
                <EventAvailability
                  attendees={attendeesForAvailability}
                  start={eventPeriod.start}
                  end={eventPeriod.end}
                  timeZone={watchedTimezone}
                  event={event}
                  onPick={allDay || isSubmitting ? undefined : moveTo}
                />
              )}
            </FormItem>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('eventForm.location.label.string')}
                    </FormLabel>
                    <div className={cn('relative')}>
                      <MapPin
                        className={cn(
                          'text-muted-foreground absolute top-2.5 left-3 h-4 w-4'
                        )}
                      />
                      <FormControl>
                        <Input
                          className={cn('pl-9', plainWhenInvalid)}
                          placeholder={t(
                            'eventForm.location.placeholder.string'
                          )}
                          {...field}
                        />
                      </FormControl>
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('eventForm.url.label.string')}</FormLabel>
                    <div className={cn('relative')}>
                      <Link
                        className={cn(
                          'text-muted-foreground absolute top-2.5 left-3 h-4 w-4'
                        )}
                      />
                      <FormControl>
                        <Input
                          className={cn('pl-9', plainWhenInvalid)}
                          type="url"
                          placeholder={t('eventForm.url.placeholder.string')}
                          {...field}
                        />
                      </FormControl>
                      {/* In the wrapper: a new child of FormItem would add space. */}
                      <FormMessage className="sr-only" />
                    </div>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('eventForm.description.label.string')}
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t(
                        'eventForm.description.placeholder.string'
                      )}
                      {...field}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
          <aside
            aria-label={t('eventForm.options.string')}
            className="bg-muted/30 flex min-w-0 flex-col gap-5 border-t px-6 py-5 lg:border-t-0 lg:border-l"
          >
            <h3 className="text-sm font-semibold">
              {t('eventForm.options.string')}
            </h3>
            <div
              ref={reminderListRef}
              role="group"
              aria-labelledby={`${formId}-reminders`}
              className={cn('flex flex-col gap-2')}
            >
              <div className={cn('flex items-center justify-between')}>
                <span
                  id={`${formId}-reminders`}
                  className={cn('text-sm font-medium')}
                >
                  {t('eventForm.reminders.label.string')}
                </span>
                <AddButton
                  label={t('eventForm.reminders.add.string')}
                  onClick={() =>
                    appendReminder({ method: 'popup', minutes_before: 15 })
                  }
                />
              </div>

              {reminderFields.map((field, index) => (
                <div
                  key={field.id}
                  data-focus-item={field.id}
                  role="group"
                  aria-label={t('eventForm.reminders.item.string', {
                    number: index + 1,
                  })}
                  className={cn('flex flex-wrap items-center gap-2')}
                >
                  <FormField
                    control={form.control}
                    name={`reminders.${index}.method`}
                    render={({ field }) => (
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <SelectTrigger
                          aria-label={t('eventForm.reminders.method.string')}
                          className={cn('w-[130px]')}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="popup">
                            {t('eventForm.reminders.methods.popup.string')}
                          </SelectItem>
                          <SelectItem value="email">
                            {t('eventForm.reminders.methods.email.string')}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`reminders.${index}.minutes_before`}
                    render={({ field }) => (
                      <div className={cn('flex items-center gap-1')}>
                        <Input
                          type="number"
                          min={0}
                          aria-labelledby={`${formId}-minutes-${index}`}
                          className={cn('w-20')}
                          value={field.value}
                          onChange={(e) =>
                            field.onChange(Number(e.target.value))
                          }
                        />
                        <span
                          id={`${formId}-minutes-${index}`}
                          className={cn('text-muted-foreground text-sm')}
                        >
                          {t('eventForm.reminders.minutesBefore.string')}
                        </span>
                      </div>
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeReminder(index)}
                    aria-label={t(
                      'eventForm.reminders.remove_numbered.string',
                      { number: index + 1 }
                    )}
                  >
                    <Trash2 className={cn('text-destructive h-4 w-4')} />
                  </Button>
                </div>
              ))}
            </div>
            <div className={cn('grid gap-4 max-lg:sm:grid-cols-3')}>
              <FormField
                control={form.control}
                name="visibility"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('eventForm.visibility.label.string')}
                    </FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue
                            placeholder={t(
                              'eventForm.visibility.placeholder.string'
                            )}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="public">
                          {t('eventForm.visibility.options.public.string')}
                        </SelectItem>
                        <SelectItem value="private">
                          {t('eventForm.visibility.options.private.string')}
                        </SelectItem>
                        <SelectItem value="confidential">
                          {t(
                            'eventForm.visibility.options.confidential.string'
                          )}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="show_as"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('eventForm.showAs.label.string')}</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue
                            placeholder={t(
                              'eventForm.showAs.placeholder.string'
                            )}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="busy">
                          {t('eventForm.showAs.options.busy.string')}
                        </SelectItem>
                        <SelectItem value="free">
                          {t('eventForm.showAs.options.free.string')}
                        </SelectItem>
                        <SelectItem value="out-of-office">
                          {t('eventForm.showAs.options.outOfOffice.string')}
                        </SelectItem>
                        <SelectItem value="tentative">
                          {t('eventForm.showAs.options.tentative.string')}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('eventForm.status.label.string')}</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue
                            placeholder={t(
                              'eventForm.status.placeholder.string'
                            )}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="confirmed">
                          {t('eventForm.status.options.confirmed.string')}
                        </SelectItem>
                        <SelectItem value="tentative">
                          {t('eventForm.status.options.tentative.string')}
                        </SelectItem>
                        <SelectItem value="cancelled">
                          {t('eventForm.status.options.cancelled.string')}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="categories"
              render={({ field }) => (
                <FormItem>
                  <EventLabelPicker
                    value={field.value}
                    onChange={field.onChange}
                    labels={preferenceLabels}
                    title={
                      <FormLabel>
                        {t('eventForm.labels.label.string')}
                      </FormLabel>
                    }
                  />
                </FormItem>
              )}
            />
          </aside>
        </div>
        {hasInvalidSubmit && hasErrors && (
          <p
            role="alert"
            className="text-destructive shrink-0 px-6 pt-3 text-sm"
          >
            {t('eventForm.errors.invalid.string')}
          </p>
        )}
        <div className={formDialogFooterClassName}>
          <Button variant="outline" type="button" onClick={onCancel}>
            {t('eventForm.cancel.string')}
          </Button>
          <Button type="submit" disabled={isSubmitting || !watchedCalendarKey}>
            {isEditing
              ? t('eventForm.update.string')
              : t('eventForm.create.string')}
          </Button>
        </div>
      </form>
      <RecurrenceScopeDialog
        open={scopeDialogOpen}
        mode="edit"
        notice={
          pendingFormValues &&
          pendingFormValues.calendar_key !== resolvedCalendarKey
            ? t('eventForm.calendar.moveSeries.string')
            : undefined
        }
        onSelect={handleScopeSelect}
        onCancel={handleScopeCancel}
      />
      {bookingRefusal && (
        <ResourceConflictDialog
          error={bookingRefusal.error}
          onForce={() => void handleForceBooking()}
          onCancel={() => setBookingRefusal(null)}
          isSubmitting={isSubmitting}
        />
      )}
    </Form>
  )
}

export default memo(EventForm)
