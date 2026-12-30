import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  AlignLeft,
  Bell,
  CalendarDays,
  Check,
  CircleHelp,
  DoorOpen,
  ExternalLink,
  Eye,
  MapPin,
  Repeat,
  Tag,
  Users,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import React, { memo } from 'react'
import type {
  CalendarEvent,
  EventAttendee,
  EventReminder,
} from '../../calendars-types'
import {
  RSVP_STATUSES,
  useEventAttendance,
} from '../../hooks/use-event-attendance'
import {
  FULL_EVENT_PERMISSIONS,
  type EventPermissions,
} from '../../utils/event-permissions'
import {
  formatEventDateLabel,
  formatEventTimeLabel,
} from '../../utils/format-event-range'
import { isResourceAttendee } from '../../utils/resource-booking'
import EventDetailLabels from '../labels/event-detail-labels'

interface VisualizationProps {
  data: CalendarEvent
  /** Calendar color; events inherit color from their calendar, not per-event overrides. */
  accentColor?: string
  calendarName?: string
  permissions?: EventPermissions
  /** Timezone the calendar grid is shown in; the card uses the same one. */
  timeZone?: string
}

type CalendarsT = ReturnType<typeof useTranslations<'CALENDARS'>>

const BULLET_SEPARATOR = '·'

function formatReminderTimeBefore(t: CalendarsT, minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) {
    return t('visualization.daysBefore.string', { count: days })
  }
  if (hours > 0) {
    return t('visualization.hoursBefore.string', { count: hours })
  }
  return t('visualization.minutesBefore.string', { count: minutes })
}

/** Several facts on one line. */
const joinFacts = (...facts: string[]) => facts.join(` ${BULLET_SEPARATOR} `)

function getReminderMethodLabel(
  t: CalendarsT,
  method: EventReminder['method']
): string {
  if (method === 'email') {
    return t('eventForm.reminders.methods.email.string')
  }
  return t('eventForm.reminders.methods.popup.string')
}

/** Line of the card: icon, then content. The label is for screen readers. */
function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon
        aria-hidden="true"
        className="text-muted-foreground mt-0.5 size-4 shrink-0"
      />
      <div className="min-w-0 flex-1 leading-5">
        <span className="sr-only">{label}</span>
        {children}
      </div>
    </div>
  )
}

function AttendeeStatus({
  status,
  t,
}: {
  status: NonNullable<EventAttendee['status']>
  t: CalendarsT
}) {
  const config =
    status === 'accepted'
      ? {
          icon: Check,
          className: 'text-success',
          label: t('visualization.attendeeStatus.accepted.string'),
        }
      : status === 'declined'
        ? {
            icon: X,
            className: 'text-foreground',
            label: t('visualization.attendeeStatus.declined.string'),
          }
        : status === 'tentative'
          ? {
              icon: CircleHelp,
              className: 'text-warning',
              label: t('visualization.attendeeStatus.tentative.string'),
            }
          : {
              icon: CircleHelp,
              className: 'text-muted-foreground',
              label: t('visualization.attendeeStatus.pending.string'),
            }
  const Icon = config.icon

  return (
    <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-xs">
      <Icon aria-hidden="true" className={cn('size-3.5', config.className)} />
      {config.label}
    </span>
  )
}

function Person({
  name,
  email,
  children,
}: {
  name?: string | null
  email: string
  children?: React.ReactNode
}) {
  return (
    <li className="flex items-center gap-2 py-1">
      <span
        aria-hidden="true"
        className="bg-muted flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold uppercase"
      >
        {(name || email).charAt(0)}
      </span>
      <span className="min-w-0 flex-1 truncate" title={email}>
        {name || email}
      </span>
      {children}
    </li>
  )
}

const Visualization: React.FC<VisualizationProps> = ({
  data,
  accentColor,
  calendarName,
  permissions = FULL_EVENT_PERMISSIONS,
  timeZone,
}) => {
  const t = useTranslations('CALENDARS')
  const locale = useLocale()
  const {
    currentAttendeeStatus,
    isAttendee,
    handleAttendance,
    isAttendanceLoading,
  } = useEventAttendance(data)

  const visibility = data.visibility ?? 'public'
  const showAs = data.show_as ?? 'busy'
  const status = data.status ?? 'confirmed'

  const visibilityLabel =
    visibility === 'private'
      ? t('visualization.visibility.values.private.string')
      : visibility === 'confidential'
        ? t('visualization.visibility.values.confidential.string')
        : t('visualization.visibility.values.public.string')

  const showAsLabel =
    showAs === 'free'
      ? t('visualization.showAs.values.free.string')
      : showAs === 'tentative'
        ? t('visualization.showAs.values.tentative.string')
        : showAs === 'out-of-office'
          ? t('visualization.showAs.values.outOfOffice.string')
          : t('visualization.showAs.values.busy.string')

  const recurrence = data.recurrence
  const recurrenceLabel = recurrence
    ? recurrence.frequency === 'daily'
      ? t('visualization.frequency.daily.string')
      : recurrence.frequency === 'weekly'
        ? t('visualization.frequency.weekly.string')
        : recurrence.frequency === 'monthly'
          ? t('visualization.frequency.monthly.string')
          : t('visualization.frequency.yearly.string')
    : null

  const startDate = new Date(data.date_start ?? '')
  const endDate = new Date(data.date_end ?? '')
  const allDay = data.all_day ?? false
  // All-day bounds are UTC midnights: read them in UTC, not the display zone.
  const boundsTimeZone = allDay ? 'UTC' : timeZone
  const hasValidDates =
    !Number.isNaN(startDate.getTime()) && !Number.isNaN(endDate.getTime())
  const dateLabel = hasValidDates
    ? formatEventDateLabel(startDate, endDate, allDay, locale, boundsTimeZone)
    : ''
  const timeLabel = hasValidDates
    ? (formatEventTimeLabel(
        startDate,
        endDate,
        allDay,
        locale,
        boundsTimeZone
      ) ?? t('eventForm.allDay.label.string'))
    : null

  const organizer = data.organizer
  const otherAttendees = (data.attendees ?? []).filter(
    (attendee) =>
      !isResourceAttendee(attendee) &&
      (!organizer ||
        attendee.email.toLowerCase() !== organizer.email.toLowerCase())
  )
  // Booked resources (rooms, equipment...) are listed apart from the people.
  const resources = (data.attendees ?? []).filter(isResourceAttendee)
  const { canViewDetails } = permissions
  const struck = status === 'cancelled' || currentAttendeeStatus === 'declined'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-1.5 size-4 shrink-0 rounded"
          style={{ backgroundColor: accentColor ?? 'hsl(var(--primary))' }}
        />
        <div className="min-w-0 flex-1">
          <h2
            className={cn(
              'text-lg leading-7 font-semibold break-words',
              struck && 'line-through'
            )}
          >
            {canViewDetails
              ? data.title
              : t('visualization.restricted.title.string')}
          </h2>
          <p className="text-sm first-letter:uppercase">{dateLabel}</p>
          <p className="text-muted-foreground text-sm tabular-nums">
            {timeLabel}
          </p>
          {canViewDetails && status !== 'confirmed' && (
            <Badge variant="outline" className="mt-2">
              {status === 'cancelled'
                ? t('visualization.status.values.cancelled.string')
                : t('visualization.status.values.tentative.string')}
            </Badge>
          )}
        </div>
      </div>

      {isAttendee && status !== 'cancelled' && (
        <div
          role="group"
          aria-label={t('visualization.yourAnswer.string')}
          className="bg-muted grid grid-cols-3 gap-1 rounded-lg p-1"
        >
          {RSVP_STATUSES.map((answer) => {
            const selected = currentAttendeeStatus === answer
            return (
              <Button
                key={answer}
                type="button"
                variant={selected ? 'default' : 'ghost'}
                size="sm"
                aria-pressed={selected}
                disabled={isAttendanceLoading}
                onClick={() => {
                  // Errors are notified by RTK Query onQueryStarted.
                  handleAttendance(answer).catch(() => undefined)
                }}
              >
                {answer === 'accepted'
                  ? t('attendance.accepted.string')
                  : answer === 'tentative'
                    ? t('attendance.tentative.string')
                    : t('attendance.declined.string')}
              </Button>
            )
          })}
        </div>
      )}

      {canViewDetails && data.conference_data && (
        <Button asChild className="w-full">
          <a
            href={data.conference_data.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Video aria-hidden="true" className="size-4" />
            {t('visualization.joinMeeting.string')}
          </a>
        </Button>
      )}

      <div className="flex flex-col gap-3">
        {canViewDetails && (
          <>
            {data.location && (
              <DetailRow
                icon={MapPin}
                label={t('visualization.location.string')}
              >
                <span>{data.location}</span>
              </DetailRow>
            )}
            {data.url && (
              <DetailRow
                icon={ExternalLink}
                label={t('visualization.url.string')}
              >
                <a
                  href={data.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all underline underline-offset-2 hover:opacity-80"
                >
                  {data.url}
                </a>
              </DetailRow>
            )}
            {recurrence && (
              <DetailRow
                icon={Repeat}
                label={t('visualization.recurrence.string')}
              >
                {recurrenceLabel}
                {recurrence.interval && recurrence.interval > 1
                  ? ` ${BULLET_SEPARATOR} ${t('visualization.every.string', { count: recurrence.interval })}`
                  : null}
              </DetailRow>
            )}
            {/* An event with only its organizer is not a meeting. */}
            {otherAttendees.length > 0 && (
              <DetailRow
                icon={Users}
                label={t('visualization.attendees.string')}
              >
                <p>
                  {t('visualization.attendeesCount.string', {
                    count: otherAttendees.length,
                  })}
                </p>
                <ul className="mt-1 max-h-48 overflow-y-auto">
                  {organizer && (
                    <Person name={organizer.name} email={organizer.email}>
                      <span className="text-muted-foreground shrink-0 text-xs">
                        {t('visualization.organizer.string')}
                      </span>
                    </Person>
                  )}
                  {otherAttendees.map((attendee) => (
                    <Person
                      key={attendee.email}
                      name={attendee.name}
                      email={attendee.email}
                    >
                      {attendee.status && (
                        <AttendeeStatus status={attendee.status} t={t} />
                      )}
                    </Person>
                  ))}
                </ul>
              </DetailRow>
            )}
            {resources.length > 0 && (
              <DetailRow
                icon={DoorOpen}
                label={t('visualization.resources.string')}
              >
                <ul>
                  {resources.map((resource) => (
                    <li
                      key={resource.email}
                      className="flex items-center gap-2 py-0.5"
                    >
                      <span
                        className="min-w-0 flex-1 truncate"
                        title={resource.email}
                      >
                        {resource.name || resource.email}
                      </span>
                      {resource.status && (
                        <AttendeeStatus status={resource.status} t={t} />
                      )}
                    </li>
                  ))}
                </ul>
              </DetailRow>
            )}
            {data.description && (
              <DetailRow
                icon={AlignLeft}
                label={t('visualization.description.string')}
              >
                <p className="break-words whitespace-pre-wrap">
                  {data.description}
                </p>
              </DetailRow>
            )}
            {data.reminders && data.reminders.length > 0 && (
              <DetailRow
                icon={Bell}
                label={t('visualization.reminders.string')}
              >
                {data.reminders.map((reminder, index) => (
                  <p key={index}>
                    {joinFacts(
                      formatReminderTimeBefore(t, reminder.minutes_before),
                      getReminderMethodLabel(t, reminder.method)
                    )}
                  </p>
                ))}
              </DetailRow>
            )}
            {data.categories && data.categories.length > 0 && (
              <DetailRow icon={Tag} label={t('visualization.labels.string')}>
                <EventDetailLabels categories={data.categories} />
              </DetailRow>
            )}
          </>
        )}
        {calendarName && (
          <DetailRow
            icon={CalendarDays}
            label={t('eventForm.calendar.label.string')}
          >
            <span>{calendarName}</span>
          </DetailRow>
        )}
        <DetailRow icon={Eye} label={t('visualization.visibility.string')}>
          <span className="text-muted-foreground">
            {joinFacts(visibilityLabel, showAsLabel)}
          </span>
        </DetailRow>
      </div>
    </div>
  )
}

export default memo(Visualization)
