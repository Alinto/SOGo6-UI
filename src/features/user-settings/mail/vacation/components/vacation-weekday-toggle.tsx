'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import type { Control } from 'react-hook-form'
import { useController } from 'react-hook-form'
import { UI_WEEKDAY_KEYS } from '../mail-vacation-constants'
import type { VacationWeekdays } from '../mail-vacation-types'
import type { VacationFormValues } from './vacation-schema'

interface VacationWeekdayToggleProps {
  control: Control<VacationFormValues>
  name: 'constraints.weekdays'
  id?: string
  'aria-describedby'?: string
}

function VacationWeekdayToggle({
  control,
  name,
  id,
  'aria-describedby': ariaDescribedBy,
}: VacationWeekdayToggleProps) {
  const t = useTranslations('US_MAIL_VACATIONS')
  const { field } = useController({ control, name })

  const days = (field.value ?? {}) as VacationWeekdays
  // Static keys, so check:translations can verify them
  const labels: Record<keyof VacationWeekdays, string> = {
    monday: t('auto_reply.constraints.weekdays.monday.string'),
    tuesday: t('auto_reply.constraints.weekdays.tuesday.string'),
    wednesday: t('auto_reply.constraints.weekdays.wednesday.string'),
    thursday: t('auto_reply.constraints.weekdays.thursday.string'),
    friday: t('auto_reply.constraints.weekdays.friday.string'),
    saturday: t('auto_reply.constraints.weekdays.saturday.string'),
    sunday: t('auto_reply.constraints.weekdays.sunday.string'),
  }

  function toggleDay(key: keyof VacationWeekdays) {
    field.onChange({ ...days, [key]: !days[key] })
  }

  return (
    <div
      id={id}
      role="group"
      aria-describedby={ariaDescribedBy}
      aria-label={t('auto_reply.constraints.enable.days.string')}
      className="flex flex-wrap gap-2"
    >
      {UI_WEEKDAY_KEYS.map((key) => (
        <Button
          key={key}
          type="button"
          size="sm"
          variant={days[key] ? 'default' : 'outline'}
          aria-pressed={Boolean(days[key])}
          className={cn(!days[key] && 'text-muted-foreground')}
          onClick={() => toggleDay(key)}
        >
          {labels[key]}
        </Button>
      ))}
    </div>
  )
}

export default VacationWeekdayToggle
