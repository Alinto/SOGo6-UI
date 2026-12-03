'use client'

import { Form } from '@/components/ui/form'
import { SettingsSwitchField } from '@/features/user-settings/components/settings-field-row'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { SettingsLabelList } from '@/features/user-settings/components/settings-label-list'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import type {
  UserContactPreferences,
  UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  mapApiToContactGeneralSettings,
  mapContactsSettingsToApi,
} from '../store/address-books-utils'
import { createSchema } from './address-books-schema'

type FormValues = z.infer<ReturnType<typeof createSchema>>

interface Props {
  data: UserPreferences | undefined
  /** Saves the settings; rejects when the server refuses them. */
  update: (data: UserContactPreferences) => Promise<unknown>
}

function AddressBooksForm({ data, update }: Props) {
  const t = useTranslations('US_ADDRESS_BOOKS')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const schema = useMemo(() => createSchema(t), [t])

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: data
      ? mapApiToContactGeneralSettings(data)
      : { categories: [], creationNotification: false },
  })
  const { control, reset } = form

  useEffect(() => {
    if (data) {
      reset(mapApiToContactGeneralSettings(data))
    }
  }, [data, reset])

  async function onSubmit(values: FormValues) {
    try {
      await update(mapContactsSettingsToApi(values))
      reset(values)
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  // Built-in labels are stored under a key (the server default), translated here.
  const defaultNames: Record<string, string> = {
    CONTACT_COLLEAGUE: t('labels.CONTACT_COLLEAGUE'),
    CONTACT_COMPETITOR: t('labels.CONTACT_COMPETITOR'),
    CONTACT_CUSTOMER: t('labels.CONTACT_CUSTOMER'),
    CONTACT_FRIEND: t('labels.CONTACT_FRIEND'),
    CONTACT_FAMILY: t('labels.CONTACT_FAMILY'),
    CONTACT_BUSINESS_PARTNER: t('labels.CONTACT_BUSINESS_PARTNER'),
    CONTACT_PROVIDER: t('labels.CONTACT_PROVIDER'),
    CONTACT_PRESS: t('labels.CONTACT_PRESS'),
    CONTACT_VIP: t('labels.CONTACT_VIP'),
  }

  const { isDirty, isSubmitting } = form.formState

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <SettingsSection title={t('sections.notifications.string')}>
          <SettingsSwitchField
            control={control}
            name="creationNotification"
            label={t('creation_notification.string')}
            description={t('creation_notification.description.string')}
          />
        </SettingsSection>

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

export default memo(AddressBooksForm)
