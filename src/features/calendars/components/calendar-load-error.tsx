'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { AlertCircle } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo } from 'react'

interface CalendarLoadErrorProps {
  /** Which request failed: the calendars list or the events of the range. */
  kind: 'calendars' | 'events'
  onRetry: () => void
  className?: string
}

function CalendarLoadError({
  kind,
  onRetry,
  className,
}: CalendarLoadErrorProps) {
  const t = useTranslations('CALENDARS')

  return (
    <div
      role="alert"
      className={cn('flex flex-wrap items-center gap-2 text-sm', className)}
    >
      <AlertCircle className="text-destructive h-4 w-4 shrink-0" aria-hidden />
      <span className="text-destructive min-w-0 flex-1">
        {kind === 'calendars'
          ? t('load_error.calendars.string')
          : t('load_error.events.string')}
      </span>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        {t('load_error.retry.string')}
      </Button>
    </div>
  )
}

export default memo(CalendarLoadError)
