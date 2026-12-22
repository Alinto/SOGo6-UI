'use client'

import { DatePickerWithRangeForm } from '@/components/ui/dates/date-range-picker-form'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  SettingsFieldRow,
  SettingsSwitchField,
} from '@/features/user-settings/components/settings-field-row'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import { createEmptyVacation } from '@/features/user-settings/mail/vacation/mail-vacation-utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { MailVacation } from '../mail-vacation-types'
import type { useUpdateMailVacationSettingsMutation } from '../store/mail-vacation-settings-api'
import {
  createVacationSchema,
  type VacationFormValues,
} from './vacation-schema'
import VacationTimeRangeField from './vacation-time-range-field'
import VacationWeekdayToggle from './vacation-weekday-toggle'

interface Props {
  data: MailVacation | undefined
  accountId: string
  timezone?: string
  vacationAllowResponseAlways: boolean
  update: ReturnType<typeof useUpdateMailVacationSettingsMutation>[0]
}

function MailVacationSettingsForm({
  data,
  accountId,
  timezone,
  vacationAllowResponseAlways,
  update,
}: Props) {
  const t = useTranslations('US_MAIL_VACATIONS')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const schema = useMemo(
    () => createVacationSchema(t, vacationAllowResponseAlways),
    [t, vacationAllowResponseAlways]
  )

  const form = useForm<VacationFormValues>({
    resolver: zodResolver(schema),
    defaultValues: data ?? createEmptyVacation(),
  })

  const { control, reset } = form

  useEffect(() => {
    if (data) {
      reset(data)
    }
  }, [data, reset])

  const enabled = useWatch({ control, name: 'enabled' })
  const constraints = useWatch({ control, name: 'constraints' })
  const enableDates = constraints?.enableDates ?? false
  const enableHours = constraints?.enableHours ?? false
  const weekdaysEnabled = constraints?.weekdaysEnabled ?? false
  const { isDirty, isSubmitting } = form.formState

  async function onSubmit(values: VacationFormValues) {
    try {
      const saved = await update({
        accountId,
        vacation: values,
        timezone,
      }).unwrap()
      reset(saved)
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="bg-card divide-y rounded-xl border">
          <SettingsSwitchField
            control={control}
            name="enabled"
            label={t('auto_reply.enable.string')}
            description={t('auto_reply.enable.description.string')}
          />
        </div>

        {enabled ? (
          <>
            <SettingsSection title={t('sections.auto_reply.string')}>
              <FormField
                control={control}
                name="customSubject"
                render={({ field }) => (
                  <SettingsFieldRow
                    label={t('auto_reply.subject.label.string')}
                    description={t('auto_reply.subject.description.string', {
                      subject: '${subject}',
                    })}
                    layout="stacked"
                  >
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </SettingsFieldRow>
                )}
              />
              <FormField
                control={control}
                name="autoReplyText"
                render={({ field }) => (
                  <SettingsFieldRow
                    label={t('auto_reply.message.string')}
                    layout="stacked"
                  >
                    <FormControl>
                      <Textarea {...field} rows={5} />
                    </FormControl>
                  </SettingsFieldRow>
                )}
              />
            </SettingsSection>

            <SettingsSection
              title={t('sections.schedule.string')}
              description={t('auto_reply.constraints.description.string')}
            >
              <div>
                <SettingsSwitchField
                  control={control}
                  name="constraints.enableDates"
                  label={t('auto_reply.constraints.enable.range.string')}
                />
                {enableDates ? (
                  <div className="px-4 pb-4 sm:px-5">
                    <DatePickerWithRangeForm
                      form={form}
                      name="constraints.dateRange"
                      label={t('auto_reply.constraints.enable.range.string')}
                    />
                  </div>
                ) : null}
              </div>
              <div>
                <SettingsSwitchField
                  control={control}
                  name="constraints.enableHours"
                  label={t('auto_reply.constraints.enable.hours.string')}
                />
                {enableHours ? (
                  <div className="px-4 pb-4 sm:px-5">
                    <VacationTimeRangeField control={control} />
                  </div>
                ) : null}
              </div>
              <div>
                <SettingsSwitchField
                  control={control}
                  name="constraints.weekdaysEnabled"
                  label={t('auto_reply.constraints.enable.days.string')}
                />
                {weekdaysEnabled ? (
                  <FormField
                    control={control}
                    name="constraints.weekdays"
                    render={() => (
                      <FormItem className="space-y-2 px-4 pb-4 sm:px-5">
                        <FormControl>
                          <VacationWeekdayToggle
                            control={control}
                            name="constraints.weekdays"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : null}
              </div>
            </SettingsSection>

            <SettingsSection title={t('sections.options.string')}>
              <FormField
                control={control}
                name="constraints.responseIntervalDays"
                render={({ field }) => (
                  <SettingsFieldRow
                    label={t('auto_reply.response.interval_days.label.string')}
                    description={t(
                      'auto_reply.response.interval_days.description.string'
                    )}
                    controlClassName="sm:w-40"
                  >
                    <FormControl>
                      <Input
                        ref={field.ref}
                        name={field.name}
                        onBlur={field.onBlur}
                        type="number"
                        inputMode="numeric"
                        min={vacationAllowResponseAlways ? 0 : 1}
                        value={field.value ?? ''}
                        onChange={(event) => {
                          const raw = event.target.value
                          field.onChange(raw === '' ? null : Number(raw))
                        }}
                        placeholder={t(
                          'auto_reply.response.interval_days.placeholder.string'
                        )}
                      />
                    </FormControl>
                  </SettingsFieldRow>
                )}
              />
              {vacationAllowResponseAlways ? (
                <SettingsSwitchField
                  control={control}
                  name="alwaysSend"
                  label={t('auto_reply.response.send_always.label.string')}
                  description={t(
                    'auto_reply.response.send_always.description.string'
                  )}
                />
              ) : null}
            </SettingsSection>
          </>
        ) : null}

        <SettingsFormActionBar
          visible={isDirty || isSubmitting}
          hint={settingsT('unsaved_changes.string')}
          onReset={() => reset(data ?? createEmptyVacation())}
          disableReset={!isDirty || isSubmitting}
          disableSubmit={!isDirty || isSubmitting}
          isLoading={isSubmitting}
          resetLabel={settingsT('actions.discard.string')}
          submitLabel={settingsT('actions.save.string')}
        />
      </form>
    </Form>
  )
}

export default memo(MailVacationSettingsForm)
