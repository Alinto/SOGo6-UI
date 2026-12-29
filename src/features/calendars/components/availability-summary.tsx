'use client'

import { cn } from '@/lib/utils'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { memo } from 'react'
import type { AttendeeAvailability } from './utils'

interface AvailabilitySummaryProps {
  availability: AttendeeAvailability
}

/** Says in words who is busy at the time chosen for the event. */
function AvailabilitySummary({ availability }: AvailabilitySummaryProps) {
  const t = useTranslations('CALENDARS.eventForm.attendees')
  const locale = useLocale()
  const { busy, tentative, unknown } = availability
  const names = (people: AttendeeAvailability['busy']) =>
    new Intl.ListFormat(locale).format(
      people.map((person) => person.name || person.email)
    )
  const hasConflict = busy.length > 0
  const allKnownFree =
    !hasConflict && tentative.length === 0 && unknown.length === 0

  return (
    <div role="status" className="flex flex-col gap-1.5 text-sm">
      {hasConflict && (
        <p className="border-warning/50 bg-warning/10 flex items-start gap-2 rounded-lg border px-3 py-2">
          <AlertTriangle
            aria-hidden="true"
            className="text-warning mt-0.5 size-4 shrink-0"
          />
          {t('conflict.string', { count: busy.length, names: names(busy) })}
        </p>
      )}
      {tentative.length > 0 && (
        <p className="flex items-start gap-2 px-1">
          <CalendarClock
            aria-hidden="true"
            className="text-muted-foreground mt-0.5 size-4 shrink-0"
          />
          {t('tentative_conflict.string', {
            count: tentative.length,
            names: names(tentative),
          })}
        </p>
      )}
      {allKnownFree && (
        <p className="flex items-center gap-2 px-1">
          <CheckCircle2
            aria-hidden="true"
            className="text-success size-4 shrink-0"
          />
          {t('all_free.string')}
        </p>
      )}
      {unknown.length > 0 && (
        <p
          className={cn(
            'text-muted-foreground flex items-start gap-2 px-1 text-xs'
          )}
        >
          <HelpCircle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {t('unknown.string', {
            count: unknown.length,
            names: names(unknown),
          })}
        </p>
      )}
    </div>
  )
}

export default memo(AvailabilitySummary)
