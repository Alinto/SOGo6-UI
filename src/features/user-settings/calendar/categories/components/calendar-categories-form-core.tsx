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
    Customer: t('labels.Customer'),
    Calls: t('labels.Calls'),
    Favorites: t('labels.Favorites'),
    Meeting: t('labels.Meeting'),
    Ideas: t('labels.Ideas'),
    Miscellaneous: t('labels.Miscellaneous'),
    Birthday: t('labels.Birthday'),
    Anniversary: t('labels.Anniversary'),
    Vacation: t('labels.Vacation'),
    Travel: t('labels.Travel'),
    Projects: t('labels.Projects'),
    Suppliers: t('labels.Suppliers'),
    Gifts: t('labels.Gifts'),
    Clients: t('labels.Clients'),
    Issues: t('labels.Issues'),
    Business: t('labels.Business'),
    Holidays: t('labels.Holidays'),
    Personal: t('labels.Personal'),
    Status: t('labels.Status'),
    Competition: t('labels.Competition'),
    FollowUp: t('labels.FollowUp'),
    PublicHoliday: t('labels.PublicHoliday'),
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
