'use client'

import { Form } from '@/components/ui/form'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { SettingsLabelList } from '@/features/user-settings/components/settings-label-list'
import type {
  UserMailCategory,
  UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  mapApiToMailCategorySettings,
  mapMailCategorySettingsToApi,
} from '../../store/mail-utils'
import { createSchema } from './mail-categories-schema'

type FormValues = z.infer<ReturnType<typeof createSchema>>

interface Props {
  data: UserPreferences | undefined
  /** Saves the labels; rejects when the server refuses them. */
  update: (data: UserMailCategory) => Promise<unknown>
}

function MailCategoriesForm({ data, update }: Props) {
  const t = useTranslations('US_MAIL_CATEGORY_LABELS')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const schema = useMemo(() => createSchema(t), [t])

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: data
      ? mapApiToMailCategorySettings(data)
      : { categories: [] },
  })
  const { control, reset } = form

  useEffect(() => {
    if (data) {
      reset(mapApiToMailCategorySettings(data))
    }
  }, [data, reset])

  async function onSubmit(values: FormValues) {
    try {
      await update(mapMailCategorySettingsToApi(values))
      reset(values)
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  // Built-in labels are stored under a key (the server default), translated here.
  const defaultNames: Record<string, string> = {
    $label1: t('labels.$label1'),
    $label2: t('labels.$label2'),
    $label3: t('labels.$label3'),
    $label4: t('labels.$label4'),
    $label5: t('labels.$label5'),
  }

  const { isDirty, isSubmitting } = form.formState

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <SettingsLabelList
          control={control}
          messages={{
            title: t('list.title.string'),
            add: t('create.string'),
            empty: t('list.empty.string'),
            defaultHint: t('list.default.string'),
            nameLabel: t('list.name.string'),
            untitled: t('list.untitled.string'),
            colorLabel: (name) => t('list.color.string', { name }),
            deleteLabel: (name) =>
              t('accessibility.icon.delete.string', { name }),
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

export default memo(MailCategoriesForm)
