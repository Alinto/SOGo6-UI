'use client'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar-lazy'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { getLastInput } from '@/lib/a11y/last-input'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { cn } from '@/lib/utils'
import { CalendarIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

export interface CalendarDayDatePickerProps {
  date: Date
  onDateSelect: (date: Date) => void
  className?: string
  label?: ReactNode
}

export function CalendarDayDatePicker({
  date,
  onDateSelect,
  className,
  label,
}: CalendarDayDatePickerProps) {
  const t = useTranslations('CALENDARS.toolbar')
  const locale = useLocale()
  const [open, setOpen] = useState(false)

  return (
    <div
      className={cn(
        'inline-flex items-center gap-0.5 leading-none [&>*:first-child]:leading-none',
        className
      )}
    >
      {label}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-6 shrink-0 -translate-y-px p-0 [&_svg]:size-4"
            aria-label={t('pickDate.string')}
          >
            <CalendarIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            locale={getDateFnsLocale(locale)}
            selected={date}
            onSelect={(selected: Date | undefined) => {
              if (!selected) return
              onDateSelect(selected)
              setOpen(false)
            }}
            defaultMonth={date}
            // The focus shows on the day: only for those who use it.
            autoFocus={getLastInput() === 'other'}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
