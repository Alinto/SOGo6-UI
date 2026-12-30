'use client'

import { format } from 'date-fns'

import { Button } from '@/components/ui/button'

import { Calendar } from '@/components/ui/calendar-lazy'
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { cn } from '@/lib/utils'
import { CalendarDays } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'

interface DatePickerWithRangeFormProps {
  form: object
  name: string
  /** Accessible name: the field has no visible label of its own. */
  label?: string
  mode?: 'range' | 'single' | 'multiple' | 'default'
}

export function DatePickerWithRangeForm({
  form,
  name,
  label,
  mode = 'range',
}: DatePickerWithRangeFormProps) {
  const t = useTranslations('CALENDAR')
  const locale = useLocale()
  const formatDay = (date: Date) =>
    format(date, 'LLL dd, y', { locale: getDateFnsLocale(locale) })
  const formatRange = (range?: { from?: Date; to?: Date }) => {
    if (!range?.from) {
      return mode === 'range' ? t('pick.range.string') : t('pick.single.string')
    }
    return range.to
      ? `${formatDay(range.from)} - ${formatDay(range.to)}`
      : formatDay(range.from)
  }

  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex flex-col">
          <Popover>
            <PopoverTrigger asChild>
              <FormControl>
                <Button
                  variant={'outline'}
                  aria-label={
                    label ? `${label}: ${formatRange(field.value)}` : undefined
                  }
                  className={cn(
                    'w-full justify-between text-left font-normal',
                    !field.value && 'text-muted-foreground'
                  )}
                >
                  {field.value?.from ? (
                    formatRange(field.value)
                  ) : (
                    <span>{formatRange()}</span>
                  )}
                  <CalendarDays className="ml-auto h-4 w-4 opacity-50" />
                </Button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                initialFocus
                mode={mode}
                defaultMonth={field.value?.from}
                selected={field.value}
                onSelect={field.onChange}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
