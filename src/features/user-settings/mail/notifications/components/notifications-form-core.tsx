'use client'

import { Form, FormControl, FormField } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  SettingsFieldRow,
  SettingsSwitchField,
} from '@/features/user-settings/components/settings-field-row'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import TaggedEmailInput from '@/features/user-settings/components/tagged-email-input'
import { MAX_NOTIFY_ADDRESSES } from '@/features/user-settings/mail/notifications/mail-notifications-constants'
import {
  createEmptyNotification,
  mapFormValuesToMailNotification,
  mapMailNotificationToFormValues,
} from '@/features/user-settings/mail/notifications/mail-notifications-utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useMemo } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import type { MailNotification } from '../mail-notifications-type'
import type { useUpdateMailNotificationSettingsMutation } from '../store/mail-notifications-settings-api'
import {
  createNotificationSchema,
  type NotificationFormValues,
} from './notifications-schema'

interface Props {
  data: MailNotification | undefined
  accountId: string
  update: ReturnType<typeof useUpdateMailNotificationSettingsMutation>[0]
}

function MailNotificationsSettingForm({ data, accountId, update }: Props) {
  const t = useTranslations('US_MAIL_NOTIFICATIONS')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const schema = useMemo(() => createNotificationSchema(t), [t])

  const form = useForm<NotificationFormValues>({
    resolver: zodResolver(schema),
    defaultValues: mapMailNotificationToFormValues(
      data ?? createEmptyNotification()
    ),
    mode: 'onChange',
  })

  const { control, reset } = form

  useEffect(() => {
    if (data) {
      reset(mapMailNotificationToFormValues(data))
    }
  }, [data, reset])

  const enabled = useWatch({ control, name: 'enabled' })
  const { fields, remove, insert } = useFieldArray({ control, name: 'emails' })
  const { isDirty, isSubmitting, isSubmitted, errors } = form.formState
  // Shown once a save was tried, not as soon as notifications are turned on.
  const addressesError = isSubmitted
    ? (errors.emails?.message ?? errors.emails?.root?.message)
    : undefined

  async function onSubmit(values: NotificationFormValues) {
    try {
      const saved = await update({
        accountId,
        notification: mapFormValuesToMailNotification(values),
      }).unwrap()
      reset(mapMailNotificationToFormValues(saved))
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  function handleAdd(value: string): boolean {
    if (fields.length >= MAX_NOTIFY_ADDRESSES) return false

    form.setValue('email', '', { shouldValidate: true })
    insert(fields.length, { value })
    return true
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="bg-card divide-y rounded-xl border">
          <SettingsSwitchField
            control={control}
            name="enabled"
            label={t('labels.enabled.string')}
            description={t('description.enabled.string')}
          />
        </div>

        {enabled ? (
          <SettingsSection title={t('sections.details.string')}>
            <FormField
              control={control}
              name="email"
              render={({ field }) => (
                <SettingsFieldRow
                  label={t('labels.email.string')}
                  description={t('help.email.string')}
                  layout="stacked"
                >
                  <FormControl>
                    <TaggedEmailInput
                      translationNamespace="US_MAIL_NOTIFICATIONS"
                      testId="notifications-email-input"
                      name="email"
                      tags={fields}
                      value={field.value}
                      onChange={field.onChange}
                      remove={remove}
                      handleAdd={handleAdd}
                      placeholder={t('placeholders.email.string')}
                      errors={errors}
                      maxTags={MAX_NOTIFY_ADDRESSES}
                    />
                  </FormControl>
                  {addressesError ? (
                    <p role="alert" className="text-destructive mt-2 text-sm">
                      {addressesError}
                    </p>
                  ) : null}
                </SettingsFieldRow>
              )}
            />
            <FormField
              control={control}
              name="message"
              render={({ field }) => (
                <SettingsFieldRow
                  label={t('labels.message.string')}
                  description={t('help.message.string')}
                  layout="stacked"
                >
                  <FormControl>
                    <Input
                      {...field}
                      placeholder={t('placeholders.message.string')}
                    />
                  </FormControl>
                </SettingsFieldRow>
              )}
            />
          </SettingsSection>
        ) : null}

        <SettingsFormActionBar
          visible={isDirty || isSubmitting}
          hint={settingsT('unsaved_changes.string')}
          onReset={() =>
            reset(
              mapMailNotificationToFormValues(data ?? createEmptyNotification())
            )
          }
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

export default memo(MailNotificationsSettingForm)
