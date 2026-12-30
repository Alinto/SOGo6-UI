'use client'

import { TimezoneSelect } from '@/components/ui/dates/timezones'
import { Form, FormControl, FormField } from '@/components/ui/form'
import SelectForm from '@/components/ui/forms/select-form'
import {
  SettingsFieldRow,
  SettingsSelectField,
  SettingsSwitchField,
} from '@/features/user-settings/components/settings-field-row'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import {
  PP_DEFAULT,
  type UserGeneral,
  type UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import {
  DateFormats,
  MODULES,
  TIMEFORMAT,
} from '@/features/user-settings/utils'
import { getLocales } from '@/lib/i18n/config'
import { LOCALE_NAMES, localeFromPreference } from '@/lib/i18n/locales'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLocale, useTranslations } from 'next-intl'
import { memo, useCallback, useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  mapApiToGeneralSettings,
  mapGeneralSettingsToApi,
} from '../store/general-utils'
import { schema } from './general-schema'

type GeneralFormValues = z.infer<typeof schema>

/** Translated share of each language, computed at build (see next.config). */
const PROGRESS: Record<string, number> = JSON.parse(
  process.env.TRANSLATION_PROGRESS || '{}'
)

/**
 * Today's date written in each date format, as option labels. Names are in
 * English, like formatDate() in the settings utils.
 */
function dateFormatSamples(date: Date) {
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = String(date.getFullYear())
  const shortYear = year.slice(-2)
  const shortMonth = date.toLocaleString('en-US', { month: 'short' })
  const longMonth = date.toLocaleString('en-US', { month: 'long' })
  const dayName = date.toLocaleString('en-US', { weekday: 'long' })

  return {
    short: [
      {
        value: DateFormats.DD_MMM_YY,
        label: `${day}-${shortMonth}-${shortYear}`,
      },
      { value: DateFormats.MM_DD_YY, label: `${month}/${day}/${shortYear}` },
      { value: DateFormats.DD_MM_YY, label: `${day}/${month}/${shortYear}` },
    ],
    long: [
      {
        value: DateFormats.FULL_LONG_US,
        label: `${dayName}, ${longMonth} ${day}, ${year}`,
      },
      {
        value: DateFormats.FULL_LONG_EU,
        label: `${dayName}, ${day} ${longMonth} ${year}`,
      },
      {
        value: DateFormats.MMM_DD_YYYY,
        label: `${shortMonth} ${day}, ${year}`,
      },
    ],
  }
}

const TIME_FORMAT_OPTIONS = [
  { value: TIMEFORMAT.HOUR_PM, label: '3:02 PM' },
  { value: TIMEFORMAT.HOUR, label: '15:02' },
  { value: TIMEFORMAT.HOUR_SECONDS, label: '15:02:00' },
]

interface Props {
  data: UserPreferences | undefined
  /** Saves the settings; rejects when the server refuses them. */
  update: (data: UserGeneral) => Promise<unknown>
}

function GeneralSettingsForm({ data, update }: Props) {
  const t = useTranslations('US_GENERAL')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const locale = useLocale()

  // Only the languages the app serves.
  const languageOptions = getLocales().map((code) => ({
    value: code,
    label: LOCALE_NAMES[code] ?? code,
    lang: code,
    labelRight: code in PROGRESS ? `${PROGRESS[code]}%` : undefined,
  }))

  const dateSamples = useMemo(() => dateFormatSamples(new Date()), [])

  // Until the user chooses a language, theirs is the one on screen.
  const toFormValues = useCallback(
    (preferences: UserPreferences): GeneralFormValues => ({
      ...mapApiToGeneralSettings(preferences),
      language:
        localeFromPreference(preferences.USER_GENERAL.SOGO_U_LANGUAGE) ??
        locale,
    }),
    [locale]
  )

  const form = useForm<GeneralFormValues>({
    resolver: zodResolver(schema),
    defaultValues: data ? toFormValues(data) : undefined,
  })
  const { control, reset } = form

  useEffect(() => {
    if (data) {
      reset(toFormValues(data))
    }
  }, [data, reset, toFormValues])

  async function onSubmit(values: GeneralFormValues) {
    try {
      // The profile picture is edited elsewhere: send back the saved one.
      const profilePictureSource = data
        ? mapApiToGeneralSettings(data).profilePictureSource
        : PP_DEFAULT
      await update(mapGeneralSettingsToApi({ ...values, profilePictureSource }))
      reset(values)
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  const { isDirty, isSubmitting } = form.formState

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <SettingsSection title={t('sections.language_region.string')}>
          <FormField
            control={control}
            name="language"
            render={({ field }) => (
              <SettingsFieldRow
                label={t('labels.language.string')}
                description={t('descriptions.language.string')}
                controlClassName="sm:w-60"
              >
                <SelectForm
                  value={field.value ?? 'en'}
                  onValueChange={field.onChange}
                  options={languageOptions}
                />
              </SettingsFieldRow>
            )}
          />
          <FormField
            control={control}
            name="timezone"
            render={({ field }) => (
              <SettingsFieldRow
                label={t('labels.timezone.string')}
                description={t('descriptions.timezone.string')}
                controlClassName="sm:w-60"
              >
                <FormControl>
                  <TimezoneSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    placeholder={t('placeholders.timezone.string')}
                    className="w-full"
                  />
                </FormControl>
              </SettingsFieldRow>
            )}
          />
        </SettingsSection>

        <SettingsSection title={t('sections.date_time.string')}>
          <SettingsSelectField
            control={control}
            name="shortDateStyle"
            label={t('labels.short_date_style.string')}
            options={dateSamples.short}
          />
          <SettingsSelectField
            control={control}
            name="longDateStyle"
            label={t('labels.long_date_style.string')}
            options={dateSamples.long}
          />
          <SettingsSelectField
            control={control}
            name="timeStyle"
            label={t('labels.time_style.string')}
            options={TIME_FORMAT_OPTIONS}
          />
        </SettingsSection>

        <SettingsSection title={t('sections.interface.string')}>
          <SettingsSelectField
            control={control}
            name="defaultView"
            label={t('labels.default_view.string')}
            description={t('descriptions.default_view.string')}
            options={[
              { value: MODULES.MAIL, label: t('labels.mail.string') },
              { value: MODULES.CALENDAR, label: t('labels.calendar.string') },
              { value: MODULES.CONTACTS, label: t('labels.contacts.string') },
              { value: MODULES.LAST, label: t('labels.last.string') },
            ]}
          />
          <SettingsSwitchField
            control={control}
            name="enableNotifications"
            label={t('labels.enable_notifications.string')}
            description={t('descriptions.enable_notifications.string')}
          />
          <SettingsSwitchField
            control={control}
            name="avatarEnabled"
            label={t('labels.enable_external_avatar.string')}
            description={t('descriptions.enable_external_avatar.string')}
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

export default memo(GeneralSettingsForm)
