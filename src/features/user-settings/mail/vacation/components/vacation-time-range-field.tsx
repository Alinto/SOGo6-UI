'use client'

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { useTranslations } from 'next-intl'
import type { Control } from 'react-hook-form'
import type { VacationFormValues } from './vacation-schema'

interface VacationTimeRangeFieldProps {
  control: Control<VacationFormValues>
}

function VacationTimeRangeField({ control }: VacationTimeRangeFieldProps) {
  const t = useTranslations('US_MAIL_VACATIONS')

  return (
    <div
      role="group"
      aria-label={t('auto_reply.constraints.enable.hours.string')}
      className="grid grid-cols-2 gap-4 sm:max-w-sm"
    >
      <FormField
        control={control}
        name="constraints.startTime"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              {t('auto_reply.constraints.time.start.string')}
            </FormLabel>
            <FormControl>
              <Input type="time" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="constraints.endTime"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('auto_reply.constraints.time.end.string')}</FormLabel>
            <FormControl>
              <Input type="time" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  )
}

export default VacationTimeRangeField
