'use client'

import { EmailsTagInput } from '@/components/ui/emails-tag-input'
import { Form, FormControl, FormField } from '@/components/ui/form'
import SelectForm from '@/components/ui/forms/select-form'
import { ReminderPicker } from '@/components/ui/reminder-picker'
import { TimePicker } from '@/components/ui/time-picker'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useGetCalendarsQuery } from '@/features/calendars/store/calendars-api'
import {
  SettingsFieldRow,
  SettingsSelectField,
  SettingsSwitchField,
} from '@/features/user-settings/components/settings-field-row'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import type {
  UserCalendarGeneral,
  UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import {
  apiToCalendarGeneral,
  calendarGeneralToApi,
} from '../../store/calendar-utils'
import { schema } from './calendar-general-schema'

type CalendarGeneralFormValues = z.infer<typeof schema>

interface Props {
  data: UserPreferences | undefined
  /** Saves the settings; rejects when the server refuses them. */
  update: (data: UserCalendarGeneral) => Promise<unknown>
}

type CalendarOptionSource = {
  key?: string
  id?: string
  name: string
}

export function calendarDefaultLabel(
  value: string,
  translate: (key: string) => string
) {
  switch (value) {
    case 'SOGO_DEFAULT_CALENDAR':
      return translate('calendarDefault.SOGO_DEFAULT_CALENDAR')
    case 'SOGO_BIRTHDAY_CALENDAR':
      return translate('calendarDefault.SOGO_BIRTHDAY_CALENDAR')
    case 'SOGO_ANNIVERSARY_CALENDAR':
      return translate('calendarDefault.SOGO_ANNIVERSARY_CALENDAR')
    default:
      return value
  }
}

export function buildCalendarDefaultOptions(
  current: string,
  calendars: CalendarOptionSource[] | undefined,
  translate: (key: string) => string
) {
  const options = (calendars ?? [])
    .map((calendar) => ({
      value: calendar.key ?? calendar.id ?? '',
      label: calendar.name,
    }))
    .filter((option) => option.value)
  if (current && !options.some((option) => option.value === current)) {
    options.unshift({
      value: current,
      label: calendarDefaultLabel(current, translate),
    })
  }
  return options
}

/** "HH:MM" <-> TimePicker value (undefined lets the picker use its default). */
export function parseTime(value: string | undefined) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value ?? '')
  return match
    ? { hours: Number(match[1]), minutes: Number(match[2]) }
    : undefined
}

function formatTime({ hours, minutes }: { hours: number; minutes: number }) {
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/** Days 0..6 in display order, starting at the chosen first day of the week. */
export function orderWeekdays<T>(days: T[], firstDay: number) {
  const start = Number.isInteger(firstDay) ? ((firstDay % 7) + 7) % 7 : 0
  return [...days.slice(start), ...days.slice(0, start)]
}

function CalendarGeneralSettingsForm({ data, update }: Props) {
  const t = useTranslations('US_CALENDARS')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const { data: calendars } = useGetCalendarsQuery()

  const form = useForm<CalendarGeneralFormValues>({
    resolver: zodResolver(schema),
    defaultValues: data ? apiToCalendarGeneral(data) : undefined,
  })
  const { control, reset } = form

  useEffect(() => {
    if (data) {
      reset(apiToCalendarGeneral(data))
    }
  }, [data, reset])

  async function onSubmit(values: CalendarGeneralFormValues) {
    try {
      await update(calendarGeneralToApi(values))
      reset(values)
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  const firstDay = useWatch({ control, name: 'calendarViewFirstDay' })
  const noInvitation = useWatch({ control, name: 'noInvitation' })

  const firstDayOptions = useMemo(
    () => [
      { value: '0', label: t('calendarViewFirstDay.0') },
      { value: '1', label: t('calendarViewFirstDay.1') },
      { value: '2', label: t('calendarViewFirstDay.2') },
      { value: '3', label: t('calendarViewFirstDay.3') },
      { value: '4', label: t('calendarViewFirstDay.4') },
      { value: '5', label: t('calendarViewFirstDay.5') },
      { value: '6', label: t('calendarViewFirstDay.6') },
    ],
    [t]
  )

  const weekdays = useMemo(
    () =>
      orderWeekdays(
        [
          {
            value: '0',
            label: t('calendarDaysShowed.0'),
            short: t('calendarDaysShowed.short.0'),
          },
          {
            value: '1',
            label: t('calendarDaysShowed.1'),
            short: t('calendarDaysShowed.short.1'),
          },
          {
            value: '2',
            label: t('calendarDaysShowed.2'),
            short: t('calendarDaysShowed.short.2'),
          },
          {
            value: '3',
            label: t('calendarDaysShowed.3'),
            short: t('calendarDaysShowed.short.3'),
          },
          {
            value: '4',
            label: t('calendarDaysShowed.4'),
            short: t('calendarDaysShowed.short.4'),
          },
          {
            value: '5',
            label: t('calendarDaysShowed.5'),
            short: t('calendarDaysShowed.short.5'),
          },
          {
            value: '6',
            label: t('calendarDaysShowed.6'),
            short: t('calendarDaysShowed.short.6'),
          },
        ],
        Number(firstDay)
      ),
    [t, firstDay]
  )

  const classOptions = useMemo(
    () => [
      { value: 'PUBLIC', label: t('calendarStatus.PUBLIC') },
      { value: 'CONFIDENTIAL', label: t('calendarStatus.CONFIDENTIAL') },
      { value: 'PRIVATE', label: t('calendarStatus.PRIVATE') },
    ],
    [t]
  )

  const { isDirty, isSubmitting } = form.formState

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <SettingsSection title={t('general_sections.week.string')}>
          <FormField
            control={control}
            name="calendarViewFirstDay"
            render={({ field }) => (
              <SettingsFieldRow
                label={t('calendarViewFirstDay.string')}
                controlClassName="sm:w-60"
              >
                <SelectForm
                  value={String(field.value ?? '')}
                  onValueChange={(value) => field.onChange(Number(value))}
                  options={firstDayOptions}
                />
              </SettingsFieldRow>
            )}
          />
          <FormField
            control={control}
            name="calendarDaysShowed"
            render={({ field }) => (
              <SettingsFieldRow
                label={t('calendarDaysShowed.string')}
                description={t('calendarDaysShowed.description.string')}
              >
                <FormControl>
                  <ToggleGroup
                    type="multiple"
                    variant="outline"
                    size="sm"
                    aria-label={t('calendarDaysShowed.string')}
                    className="w-full sm:w-auto"
                    value={(field.value ?? []).map(String)}
                    onValueChange={(values) =>
                      field.onChange(values.map(Number).sort((a, b) => a - b))
                    }
                  >
                    {weekdays.map((day) => (
                      <ToggleGroupItem
                        key={day.value}
                        value={day.value}
                        aria-label={day.label}
                        title={day.label}
                        className="px-2"
                      >
                        {day.short}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </FormControl>
              </SettingsFieldRow>
            )}
          />
          <FormField
            control={control}
            name="calendarFirstWeekContainsDate"
            render={({ field }) => (
              <SettingsFieldRow
                label={t('calendarFirstWeekContainsDate.string')}
                description={t(
                  'calendarFirstWeekContainsDate.description.string'
                )}
                controlClassName="sm:w-60"
              >
                <SelectForm
                  value={String(field.value ?? '')}
                  onValueChange={(value) => field.onChange(Number(value))}
                  options={[
                    {
                      value: '1',
                      label: t('calendarFirstWeekContainsDate.1'),
                    },
                    {
                      value: '4',
                      label: t('calendarFirstWeekContainsDate.4'),
                    },
                    {
                      value: '7',
                      label: t('calendarFirstWeekContainsDate.7'),
                    },
                  ]}
                />
              </SettingsFieldRow>
            )}
          />
          <FormField
            control={control}
            name="workdayStartTime"
            render={({ field: start }) => (
              <SettingsFieldRow label={t('workingHours.string')}>
                <FormControl>
                  <div
                    role="group"
                    aria-label={t('workingHours.string')}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2"
                  >
                    <div role="group" aria-label={t('workdayStartTime.string')}>
                      <TimePicker
                        value={parseTime(start.value)}
                        onChange={(value) => start.onChange(formatTime(value))}
                        defaultHours={9}
                      />
                    </div>
                    <span className="text-muted-foreground text-sm">
                      {t('workingHours.separator.string')}
                    </span>
                    <FormField
                      control={control}
                      name="workdayEndTime"
                      render={({ field: end }) => (
                        <div
                          role="group"
                          aria-label={t('workdayEndTime.string')}
                        >
                          <TimePicker
                            value={parseTime(end.value)}
                            onChange={(value) =>
                              end.onChange(formatTime(value))
                            }
                            defaultHours={18}
                          />
                        </div>
                      )}
                    />
                  </div>
                </FormControl>
              </SettingsFieldRow>
            )}
          />
          <SettingsSwitchField
            control={control}
            name="busyOffHours"
            label={t('busyOffHours.string')}
            description={t('busyOffHours.description.string')}
          />
        </SettingsSection>

        <SettingsSection title={t('general_sections.new_items.string')}>
          <FormField
            control={control}
            name="calendarDefault"
            render={({ field }) => (
              <SettingsFieldRow
                label={t('calendarDefault.string')}
                description={t('calendarDefault.description.string')}
                controlClassName="sm:w-60"
              >
                <SelectForm
                  value={field.value ?? ''}
                  onValueChange={field.onChange}
                  options={buildCalendarDefaultOptions(
                    field.value ?? '',
                    calendars,
                    t
                  )}
                />
              </SettingsFieldRow>
            )}
          />
          <SettingsSelectField
            control={control}
            name="eventDefaultClass"
            label={t('eventDefaultClass.string')}
            options={classOptions}
          />
          <SettingsSelectField
            control={control}
            name="taskDefaultClass"
            label={t('taskDefaultClass.string')}
            options={classOptions}
          />
          <SettingsSelectField
            control={control}
            name="journalDefaultClass"
            label={t('journalDefaultClass.string')}
            options={classOptions}
          />
        </SettingsSection>

        <SettingsSection title={t('general_sections.reminders.string')}>
          <FormField
            control={control}
            name="eventDefaultReminder"
            render={({ field }) => (
              <SettingsFieldRow
                label={t('eventDefaultReminder.string')}
                controlClassName="sm:w-60"
              >
                <ReminderPicker value={field.value} onChange={field.onChange} />
              </SettingsFieldRow>
            )}
          />
          <FormField
            control={control}
            name="taskDefaultReminder"
            render={({ field }) => (
              <SettingsFieldRow
                label={t('taskDefaultReminder.string')}
                controlClassName="sm:w-60"
              >
                <ReminderPicker value={field.value} onChange={field.onChange} />
              </SettingsFieldRow>
            )}
          />
          <FormField
            control={control}
            name="journalDefaultReminder"
            render={({ field }) => (
              <SettingsFieldRow
                label={t('journalDefaultReminder.string')}
                controlClassName="sm:w-60"
              >
                <ReminderPicker value={field.value} onChange={field.onChange} />
              </SettingsFieldRow>
            )}
          />
        </SettingsSection>

        <SettingsSection title={t('general_sections.invitations.string')}>
          <SettingsSwitchField
            control={control}
            name="noInvitation"
            label={t('noInvitation.string')}
            description={t('noInvitation.description.string')}
          />
          {noInvitation ? (
            <FormField
              control={control}
              name="noInvitationWhitelist"
              render={({ field }) => (
                <SettingsFieldRow
                  label={t('noInvitationWhitelist.string')}
                  description={t('noInvitationWhitelist.description.string')}
                  layout="stacked"
                >
                  <FormControl>
                    <EmailsTagInput
                      value={field.value}
                      onChange={field.onChange}
                      maxEmails={20}
                    />
                  </FormControl>
                </SettingsFieldRow>
              )}
            />
          ) : null}
          <SettingsSwitchField
            control={control}
            name="calendarCreationNotif"
            label={t('calendarCreationNotif.string')}
          />
        </SettingsSection>

        <SettingsSection
          title={t('general_sections.caldav.string')}
          description={t('general_sections.caldav.description.string')}
        >
          <SettingsSwitchField
            control={control}
            name="doNotSendInvitFromDav"
            label={t('doNotSendInvitFromDav.string')}
            description={t('doNotSendInvitFromDav.description.string')}
          />
          <SettingsSwitchField
            control={control}
            name="davForceSyncFromClient"
            label={t('davForceSyncFromClient.string')}
            description={t('davForceSyncFromClient.description.string')}
          />
        </SettingsSection>

        <SettingsFormActionBar
          visible={isDirty || isSubmitting}
          hint={settingsT('unsaved_changes.string')}
          onReset={() => reset()}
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

export default memo(CalendarGeneralSettingsForm)
