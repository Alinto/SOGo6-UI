'use client'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar-lazy'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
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

  // The library's own labels are in English in every locale.
  const labels = {
    labelPrevious: () => t('previous_month.string'),
    labelNext: () => t('next_month.string'),
    labelDayButton: (
      day: Date,
      modifiers: { today?: boolean; selected?: boolean }
    ) =>
      [
        modifiers.today && t('today.string'),
        new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(day),
        modifiers.selected && t('selected_day.string'),
      ]
        .filter(Boolean)
        .join(', '),
  }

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
            labels={labels}
            selected={date}
            onSelect={(selected: Date | undefined) => {
              if (!selected) return
              onDateSelect(selected)
              setOpen(false)
            }}
            defaultMonth={date}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
