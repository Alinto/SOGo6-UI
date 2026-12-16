'use client'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useLocale, useTranslations } from 'next-intl'
import { memo } from 'react'
import type { ResourceBookingError } from '../calendars-types'

interface ResourceConflictDialogProps {
  /** The refused booking: render the dialog only while there is one. */
  error: ResourceBookingError
  /** Saves again with `force: true`; offered only when every resource allows it. */
  onForce: () => void
  onCancel: () => void
  isSubmitting?: boolean
}

function formatSlot(start: string, end: string, locale: string): string {
  const from = new Date(start)
  const to = new Date(end)
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return ''
  const sameDay = from.toDateString() === to.toDateString()
  const dateTime: Intl.DateTimeFormatOptions = {
    dateStyle: 'medium',
    timeStyle: 'short',
  }
  const startLabel = from.toLocaleString(locale, dateTime)
  const endLabel = sameDay
    ? to.toLocaleTimeString(locale, { timeStyle: 'short' })
    : to.toLocaleString(locale, dateTime)
  return `${startLabel} – ${endLabel}`
}

/**
 * A resource of the event is already booked on its slot: nothing was saved.
 * Lists the bookings in the way (slot only, never their content) and, when
 * every resource allows it, offers to book anyway.
 */
function ResourceConflictDialog({
  error,
  onForce,
  onCancel,
  isSubmitting,
}: ResourceConflictDialogProps) {
  const t = useTranslations('CALENDARS')
  const locale = useLocale()

  return (
    <AlertDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onCancel()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('resourceConflict.title.string')}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {error.forceable
              ? t('resourceConflict.forceable.string')
              : t('resourceConflict.not_forceable.string')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error.conflicts.length > 0 && (
          <ul
            className="flex max-h-60 flex-col gap-2 overflow-y-auto py-2 text-sm"
            aria-label={t('resourceConflict.list.string')}
          >
            {error.conflicts.map((conflict, index) => (
              <li
                key={`${conflict.resource_email}-${conflict.date_start}-${index}`}
                className="border-border rounded-md border px-3 py-2"
              >
                <p className="font-medium">{conflict.resource_name}</p>
                <p className="text-muted-foreground text-xs">
                  {formatSlot(conflict.date_start, conflict.date_end, locale)}
                </p>
              </li>
            ))}
          </ul>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel type="button" onClick={onCancel}>
            {t('resourceConflict.cancel.string')}
          </AlertDialogCancel>
          {error.forceable && (
            <Button type="button" onClick={onForce} disabled={isSubmitting}>
              {t('resourceConflict.force.string')}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default memo(ResourceConflictDialog)
