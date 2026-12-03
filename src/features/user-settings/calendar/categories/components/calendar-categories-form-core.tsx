'use client'

import { Form } from '@/components/ui/form'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { SettingsLabelList } from '@/features/user-settings/components/settings-label-list'
import type {
  UserCalendarCategory,
  UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  mapApiToCalendarCategorySettings,
  mapCalendarCategorySettingsToApi,
} from '../../store/calendar-utils'
import { createSchema } from './calendar-categories-schema'

type FormValues = z.infer<ReturnType<typeof createSchema>>

interface Props {
  data: UserPreferences | undefined
  /** Saves the labels; rejects when the server refuses them. */
  update: (data: UserCalendarCategory) => Promise<unknown>
}

function CalendarCategoriesForm({ data, update }: Props) {
  const t = useTranslations('US_CALENDARS')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const schema = useMemo(() => createSchema(t), [t])

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: data
      ? mapApiToCalendarCategorySettings(data)
      : { categories: [] },
  })
  const { control, reset } = form

  useEffect(() => {
    if (data) {
      reset(mapApiToCalendarCategorySettings(data))
    }
  }, [data, reset])

  async function onSubmit(values: FormValues) {
    try {
      await update(mapCalendarCategorySettingsToApi(values))
      reset(values)
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  // Built-in labels are stored under a key (the server default), translated here.
  const defaultNames: Record<string, string> = {
    CAL_CUSTOMER: t('labels.CAL_CUSTOMER'),
    CAL_CALLS: t('labels.CAL_CALLS'),
    CAL_FAVORITES: t('labels.CAL_FAVORITES'),
    CAL_MEETING: t('labels.CAL_MEETING'),
    CAL_IDEAS: t('labels.CAL_IDEAS'),
    CAL_MISCELLANEOUS: t('labels.CAL_MISCELLANEOUS'),
    CAL_BIRTHDAY: t('labels.CAL_BIRTHDAY'),
    CAL_ANNIVERSARY: t('labels.CAL_ANNIVERSARY'),
    CAL_VACATION: t('labels.CAL_VACATION'),
    CAL_TRAVEL: t('labels.CAL_TRAVEL'),
    CAL_PROJECTS: t('labels.CAL_PROJECTS'),
    CAL_SUPPLIERS: t('labels.CAL_SUPPLIERS'),
    CAL_GIFTS: t('labels.CAL_GIFTS'),
    CAL_CLIENTS: t('labels.CAL_CLIENTS'),
    CAL_ISSUES: t('labels.CAL_ISSUES'),
    CAL_BUSINESS: t('labels.CAL_BUSINESS'),
    CAL_HOLIDAYS: t('labels.CAL_HOLIDAYS'),
    CAL_PERSONAL: t('labels.CAL_PERSONAL'),
    CAL_STATUS: t('labels.CAL_STATUS'),
    CAL_COMPETITION: t('labels.CAL_COMPETITION'),
    CAL_FOLLOW_UP: t('labels.CAL_FOLLOW_UP'),
    CAL_PUBLIC_HOLIDAY: t('labels.CAL_PUBLIC_HOLIDAY'),
  }

  const { isDirty, isSubmitting } = form.formState

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <SettingsLabelList
          control={control}
          messages={{
            title: t('labels.list.title.string'),
            add: t('labels.create.string'),
            empty: t('labels.list.empty.string'),
            defaultHint: t('labels.list.default.string'),
            nameLabel: t('labels.list.name.string'),
            untitled: t('labels.list.untitled.string'),
            colorLabel: (name) => t('labels.list.color.string', { name }),
            deleteLabel: (name) =>
              t('labels.accessibility.icon.delete.string', { name }),
            defaultName: (name) => defaultNames[name] ?? name,
          }}
        />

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

export default memo(CalendarCategoriesForm)
