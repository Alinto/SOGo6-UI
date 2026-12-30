'use client'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar-core'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useLabelWithValue } from '@/components/ui/use-label-with-value'
import { getLastInput } from '@/lib/a11y/last-input'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { cn } from '@/lib/utils'
import {
  addDays,
  format,
  isValid,
  nextMonday,
  parse,
  startOfDay,
} from 'date-fns'
import { CalendarIcon, Clock, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { forwardRef, memo, useId, useMemo, useState } from 'react'

/**
 * Value format, the same as the native inputs it replaces, so forms keep
 * their parsing code:
 * - mode "datetime": `yyyy-MM-ddTHH:mm` (local time), like `datetime-local`
 * - mode "date": `yyyy-MM-dd`, like `type="date"`
 * An empty string means no date.
 */
export type DateTimePickerMode = 'datetime' | 'date'

const DATE_FORMAT = 'yyyy-MM-dd'
const DATETIME_FORMAT = "yyyy-MM-dd'T'HH:mm"
const TIME_STEP_MINUTES = 15

export function parseDateTimeValue(
  value: string | null | undefined,
  mode: DateTimePickerMode
): Date | null {
  if (!value) return null
  // A date-only value in datetime mode (all-day toggled off) reads as midnight.
  const normalized =
    mode === 'datetime' && value.length === 10 ? `${value}T00:00` : value
  const parsed = parse(
    mode === 'date' ? normalized.slice(0, 10) : normalized.slice(0, 16),
    mode === 'date' ? DATE_FORMAT : DATETIME_FORMAT,
    new Date()
  )
  return isValid(parsed) ? parsed : null
}

export function formatDateTimeValue(
  date: Date | null,
  mode: DateTimePickerMode
): string {
  if (!date) return ''
  return format(date, mode === 'date' ? DATE_FORMAT : DATETIME_FORMAT)
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function buildTimeOptions(current: string | null): string[] {
  const options: string[] = []
  for (let m = 0; m < 24 * 60; m += TIME_STEP_MINUTES) {
    options.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`)
  }
  if (current && !options.includes(current)) {
    options.push(current)
    options.sort()
  }
  return options
}

/** Opens on the chosen day (or today), not on the arrows above the days. */
function focusCurrentDay(event: Event) {
  // The focus shows on the day: only for those who use it.
  if (getLastInput() !== 'other') return
  const day = (event.currentTarget as HTMLElement).querySelector<HTMLElement>(
    '[role="grid"] button[tabindex="0"]'
  )
  if (!day) return
  event.preventDefault()
  day.focus({ preventScroll: true })
}

export interface DateTimePickerProps {
  value: string | null | undefined
  onChange: (value: string) => void
  mode?: DateTimePickerMode
  /** Hour used when a day is picked and the value had no time yet. */
  defaultHour?: number
  placeholder?: string
  /** Show Today / Tomorrow / Next week shortcuts. */
  shortcuts?: boolean
  /** Show a button that clears the value. */
  clearable?: boolean
  /** Year/month dropdowns in the caption (birthdays…). */
  captionDropdowns?: boolean
  disabled?: boolean
  id?: string
  className?: string
  /** Visual style of the trigger: "input" looks like a field, "chip" is compact. */
  variant?: 'input' | 'chip'
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  'data-testid'?: string
}

const DateTimePicker = forwardRef<HTMLButtonElement, DateTimePickerProps>(
  function DateTimePicker(
    {
      value,
      onChange,
      mode = 'datetime',
      defaultHour = 9,
      placeholder,
      shortcuts = false,
      clearable = true,
      captionDropdowns = false,
      disabled = false,
      id,
      className,
      variant = 'input',
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'data-testid': testId,
    },
    ref
  ) {
    const t = useTranslations('COMPONENTS')
    const locale = useLocale()
    const dateLocale = useMemo(() => getDateFnsLocale(locale), [locale])
    const [open, setOpen] = useState(false)
    const ownId = useId()
    const buttonId = id ?? ownId
    const valueId = `${ownId}-value`
    const clearId = `${ownId}-clear`
    const labelledBy = useLabelWithValue(buttonId, valueId, ariaLabel)

    const date = parseDateTimeValue(value, mode)
    const time = date && mode === 'datetime' ? format(date, 'HH:mm') : null
    const timeOptions = buildTimeOptions(time)

    const label = date
      ? format(date, mode === 'date' ? 'PPP' : 'PP, p', {
          locale: dateLocale,
        })
      : (placeholder ?? t('date-time-picker.placeholder'))

    const commit = (next: Date | null) => {
      onChange(formatDateTimeValue(next, mode))
    }

    const withTime = (day: Date, base: Date | null) => {
      const next = startOfDay(day)
      if (mode === 'datetime') {
        next.setHours(base ? base.getHours() : defaultHour)
        next.setMinutes(base ? base.getMinutes() : 0)
      }
      return next
    }

    const handleDaySelect = (day: Date | undefined) => {
      if (!day) return
      commit(withTime(day, date))
      if (mode === 'date') setOpen(false)
    }

    const handleTimeChange = (nextTime: string) => {
      const [h, m] = nextTime.split(':').map(Number)
      const next = date ? new Date(date) : withTime(new Date(), null)
      next.setHours(h, m, 0, 0)
      commit(next)
    }

    const applyShortcut = (day: Date) => {
      commit(withTime(day, date))
      setOpen(false)
    }

    const today = startOfDay(new Date())

    return (
      <div className={cn('flex min-w-0 items-center gap-1', className)}>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              ref={ref}
              id={buttonId}
              type="button"
              variant="outline"
              disabled={disabled}
              aria-label={ariaLabel}
              aria-labelledby={labelledBy}
              aria-describedby={ariaDescribedBy}
              aria-invalid={ariaInvalid}
              data-testid={testId}
              data-value={formatDateTimeValue(date, mode)}
              className={cn(
                'min-w-0 justify-start gap-2 font-normal',
                variant === 'input' && 'h-9 w-full px-3',
                variant === 'chip' && 'h-8 rounded-full px-3 text-xs',
                !date && 'text-muted-foreground',
                ariaInvalid && 'border-destructive'
              )}
            >
              <CalendarIcon
                className="h-4 w-4 shrink-0 opacity-70"
                aria-hidden
              />
              <span id={valueId} className="truncate">
                {label}
              </span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-auto p-0"
            align="start"
            onOpenAutoFocus={focusCurrentDay}
            data-testid={testId ? `${testId}-popover` : undefined}
          >
            <div className="flex flex-col sm:flex-row">
              {shortcuts && (
                <div className="flex flex-row gap-1 border-b p-2 sm:flex-col sm:border-r sm:border-b-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="justify-start"
                    onClick={() => applyShortcut(today)}
                  >
                    {t('date-time-picker.today')}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="justify-start"
                    onClick={() => applyShortcut(addDays(today, 1))}
                  >
                    {t('date-time-picker.tomorrow')}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="justify-start"
                    onClick={() => applyShortcut(nextMonday(today))}
                  >
                    {t('date-time-picker.next_week')}
                  </Button>
                  {clearable && date && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground justify-start"
                      onClick={() => {
                        commit(null)
                        setOpen(false)
                      }}
                    >
                      {t('date-time-picker.no_date')}
                    </Button>
                  )}
                </div>
              )}
              <div>
                <Calendar
                  mode="single"
                  selected={date ?? undefined}
                  defaultMonth={date ?? undefined}
                  onSelect={handleDaySelect}
                  locale={dateLocale}
                  captionLayout={captionDropdowns ? 'dropdown' : 'label'}
                  startMonth={captionDropdowns ? new Date(1900, 0) : undefined}
                  endMonth={
                    captionDropdowns
                      ? new Date(new Date().getFullYear() + 10, 11)
                      : undefined
                  }
                />
                {mode === 'datetime' && (
                  <div className="flex items-center gap-2 border-t px-3 py-2">
                    <Clock
                      className="text-muted-foreground h-4 w-4 shrink-0"
                      aria-hidden
                    />
                    <span className="text-muted-foreground text-sm">
                      {t('date-time-picker.time')}
                    </span>
                    <Select
                      value={time ?? undefined}
                      onValueChange={handleTimeChange}
                    >
                      <SelectTrigger
                        className="ml-auto h-8 w-28"
                        aria-label={t('date-time-picker.time')}
                      >
                        <SelectValue placeholder="--:--" />
                      </SelectTrigger>
                      <SelectContent className="max-h-64">
                        {timeOptions.map((option) => (
                          <SelectItem key={option} value={option}>
                            {format(parse(option, 'HH:mm', new Date()), 'p', {
                              locale: dateLocale,
                            })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>
          </PopoverContent>
        </Popover>
        {clearable && date && !disabled && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground h-8 w-8 shrink-0"
            onClick={() => commit(null)}
            id={clearId}
            aria-label={t('date-time-picker.clear')}
            aria-labelledby={
              labelledBy && `${clearId} ${labelledBy.split(' ')[0]}`
            }
            data-testid={testId ? `${testId}-clear` : undefined}
          >
            <X className="h-4 w-4" aria-hidden />
          </Button>
        )}
      </div>
    )
  }
)

export default memo(DateTimePicker)
