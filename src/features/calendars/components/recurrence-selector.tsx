'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { cn } from '@/lib/utils'
import { startOfWeek } from 'date-fns'
import { useLocale, useTranslations } from 'next-intl'
import { useId } from 'react'

export type RecurrenceRuleValue = {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'
  interval: number
  until?: string
  count?: number
  by_day?: string[]
  by_month_day?: number[]
  week_start: string
}

type EndType = 'never' | 'until' | 'count'

type RecurrenceSelectorProps = {
  value: RecurrenceRuleValue | null
  onChange: (_value: RecurrenceRuleValue | null) => void
  eventStart?: Date
  /** From FormControl: the only error is a missing end day. */
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

/**
 * UNTIL is inclusive: end of the picked local day, so an occurrence later
 * that day is kept. '' keeps "On" selected while no day is picked yet.
 */
function inputDayToUntil(day: string): string {
  if (!day) return ''
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date, 23, 59, 59).toISOString()
}

function untilToInputDay(until: string | undefined): string {
  if (!until) return ''
  const parsed = new Date(until)
  if (Number.isNaN(parsed.getTime())) return until.slice(0, 10)
  return [
    parsed.getFullYear(),
    String(parsed.getMonth() + 1).padStart(2, '0'),
    String(parsed.getDate()).padStart(2, '0'),
  ].join('-')
}

export function RecurrenceSelector({
  value,
  onChange,
  eventStart,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
}: RecurrenceSelectorProps) {
  const t = useTranslations('CALENDARS.eventForm.recurrence')
  const id = useId()
  const locale = useLocale()
  const defaultDay = eventStart
    ? ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][eventStart.getDay()]
    : 'MO'

  const mondayFirstDays = [
    { key: 'MO', label: t('days.mo.string') },
    { key: 'TU', label: t('days.tu.string') },
    { key: 'WE', label: t('days.we.string') },
    { key: 'TH', label: t('days.th.string') },
    { key: 'FR', label: t('days.fr.string') },
    { key: 'SA', label: t('days.sa.string') },
    { key: 'SU', label: t('days.su.string') },
  ]
  // Same first day as the calendar grid (Sunday in en, Monday in fr).
  const firstDay = startOfWeek(new Date(), {
    locale: getDateFnsLocale(locale),
  }).getDay()
  const offset = (firstDay + 6) % 7
  const days = [
    ...mondayFirstDays.slice(offset),
    ...mondayFirstDays.slice(0, offset),
  ]

  // Derived from the value, so turning "Repeat" off and on resets it too.
  const endType: EndType =
    value?.until !== undefined
      ? 'until'
      : value?.count !== undefined
        ? 'count'
        : 'never'

  const enabled = value !== null

  const rule = value ?? {
    frequency: 'weekly' as const,
    interval: 1,
    by_day: [defaultDay],
    week_start: 'MO',
  }

  const handleToggle = (checked: boolean) => {
    if (!checked) {
      onChange(null)
      return
    }

    onChange({
      frequency: 'weekly',
      interval: 1,
      by_day: [defaultDay],
      week_start: 'MO',
    })
  }

  const update = (patch: Partial<RecurrenceRuleValue>) => {
    onChange({ ...rule, ...patch })
  }

  const toggleDay = (day: string) => {
    const current = rule.by_day ?? []
    const next = current.includes(day)
      ? current.filter((currentDay) => currentDay !== day)
      : [...current, day]

    if (next.length === 0) return

    update({ by_day: next })
  }

  const handleEndTypeChange = (type: EndType) => {
    if (type === 'never') {
      update({ until: undefined, count: undefined })
    } else if (type === 'until') {
      update({ count: undefined, until: rule.until ?? '' })
    } else {
      update({ until: undefined, count: rule.count ?? 1 })
    }
  }

  return (
    <div className={cn('flex flex-col gap-3')}>
      <div className={cn('flex items-center gap-2')}>
        <Switch
          checked={enabled}
          onCheckedChange={handleToggle}
          id="recurrence-toggle"
        />
        <Label
          htmlFor="recurrence-toggle"
          className={cn('text-sm font-medium')}
        >
          {t('repeat.string')}
        </Label>
      </div>

      {enabled && (
        <div
          role="group"
          aria-label={t('repeat.string')}
          className={cn(
            'border-border flex flex-col gap-4 rounded-md border p-4'
          )}
        >
          <div className={cn('flex items-center gap-2')}>
            <span
              id={`${id}-every`}
              className={cn('text-muted-foreground text-sm')}
            >
              {t('every.string')}
            </span>
            <Input
              type="number"
              min={1}
              aria-labelledby={`${id}-every`}
              className={cn('w-16')}
              value={rule.interval}
              onChange={(e) =>
                update({ interval: Math.max(1, parseInt(e.target.value) || 1) })
              }
            />
            <Select
              value={rule.frequency}
              onValueChange={(value) =>
                update({
                  frequency: value as RecurrenceRuleValue['frequency'],
                  by_day: value === 'weekly' ? [defaultDay] : undefined,
                  by_month_day:
                    value === 'monthly'
                      ? [eventStart?.getDate() ?? 1]
                      : undefined,
                })
              }
            >
              <SelectTrigger
                aria-label={t('unit.string')}
                className={cn('w-[130px]')}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">
                  {t('frequencies.daily.string')}
                </SelectItem>
                <SelectItem value="weekly">
                  {t('frequencies.weekly.string')}
                </SelectItem>
                <SelectItem value="monthly">
                  {t('frequencies.monthly.string')}
                </SelectItem>
                <SelectItem value="yearly">
                  {t('frequencies.yearly.string')}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {rule.frequency === 'weekly' && (
            <div
              role="group"
              aria-labelledby={`${id}-days`}
              className={cn('flex flex-col gap-1')}
            >
              <span
                id={`${id}-days`}
                className={cn('text-muted-foreground text-sm')}
              >
                {t('on.string')}
              </span>
              <div className={cn('flex gap-1')}>
                {days.map((day) => (
                  <button
                    key={day.key}
                    type="button"
                    aria-pressed={rule.by_day?.includes(day.key) ?? false}
                    onClick={() => toggleDay(day.key)}
                    className={cn(
                      'h-8 w-8 rounded-full text-xs font-medium transition-colors',
                      rule.by_day?.includes(day.key)
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    )}
                  >
                    {day.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {rule.frequency === 'monthly' && (
            <div className={cn('flex items-center gap-2')}>
              <span
                id={`${id}-on-day`}
                className={cn('text-muted-foreground text-sm')}
              >
                {t('onDay.string')}
              </span>
              <Input
                type="number"
                min={1}
                max={31}
                aria-labelledby={`${id}-on-day ${id}-of-month`}
                className={cn('w-16')}
                value={rule.by_month_day?.[0] ?? eventStart?.getDate() ?? 1}
                onChange={(e) =>
                  update({
                    by_month_day: [
                      Math.min(31, Math.max(1, parseInt(e.target.value) || 1)),
                    ],
                  })
                }
              />
              <span
                id={`${id}-of-month`}
                className={cn('text-muted-foreground text-sm')}
              >
                {t('ofTheMonth.string')}
              </span>
            </div>
          )}

          <div
            role="radiogroup"
            aria-labelledby={`${id}-ends`}
            className={cn('flex flex-col gap-2')}
          >
            <span
              id={`${id}-ends`}
              className={cn('text-muted-foreground text-sm')}
            >
              {t('ends.string')}
            </span>
            <div className={cn('flex flex-col gap-2')}>
              <label className={cn('flex cursor-pointer items-center gap-2')}>
                <input
                  type="radio"
                  name="recurrence-end"
                  checked={endType === 'never'}
                  onChange={() => handleEndTypeChange('never')}
                  className={cn('accent-primary')}
                />
                <span className={cn('text-sm')}>
                  {t('endTypes.never.string')}
                </span>
              </label>

              <label className={cn('flex cursor-pointer items-center gap-2')}>
                <input
                  type="radio"
                  name="recurrence-end"
                  checked={endType === 'until'}
                  onChange={() => handleEndTypeChange('until')}
                  className={cn('accent-primary')}
                />
                <span className={cn('text-sm')}>{t('endTypes.on.string')}</span>
                {endType === 'until' && (
                  <Input
                    type="date"
                    aria-label={t('until_day.string')}
                    aria-describedby={describedBy}
                    aria-invalid={invalid}
                    // Invalid for screen readers only: same look as before.
                    className={cn(
                      'aria-invalid:border-input aria-invalid:focus-visible:ring-ring w-auto'
                    )}
                    value={untilToInputDay(rule.until)}
                    onChange={(e) =>
                      update({ until: inputDayToUntil(e.target.value) })
                    }
                  />
                )}
              </label>

              <label className={cn('flex cursor-pointer items-center gap-2')}>
                <input
                  type="radio"
                  name="recurrence-end"
                  checked={endType === 'count'}
                  onChange={() => handleEndTypeChange('count')}
                  className={cn('accent-primary')}
                />
                <span className={cn('text-sm')}>
                  {t('endTypes.after.string')}
                </span>
                {endType === 'count' && (
                  <>
                    <Input
                      type="number"
                      min={1}
                      aria-label={t('count.string')}
                      className={cn('w-16')}
                      value={rule.count ?? 1}
                      onChange={(e) =>
                        update({
                          count: Math.max(1, parseInt(e.target.value) || 1),
                        })
                      }
                    />
                    <span className={cn('text-muted-foreground text-sm')}>
                      {t('occurrences.string')}
                    </span>
                  </>
                )}
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RecurrenceSelector
