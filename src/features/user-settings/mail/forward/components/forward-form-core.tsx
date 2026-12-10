'use client'

import { Form, FormControl, FormField } from '@/components/ui/form'
import {
  SettingsFieldRow,
  SettingsSwitchField,
} from '@/features/user-settings/components/settings-field-row'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import { MAX_FORWARD_ADDRESSES } from '@/features/user-settings/mail/forward/mail-forward-constants'
import {
  createEmptyForward,
  mapFormValuesToMailForward,
  mapMailForwardToFormValues,
} from '@/features/user-settings/mail/forward/mail-forward-utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useMemo } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import type { MailForward } from '../mail-forward-types'
import type { useUpdateMailForwardSettingsMutation } from '../store/mail-forward-settings-api'
import ForwardEmailInput from './forward-email-input'
import { createForwardSchema, type ForwardFormValues } from './forward-schema'

interface Props {
  data: MailForward | undefined
  accountId: string
  update: ReturnType<typeof useUpdateMailForwardSettingsMutation>[0]
}

function MailForwardSettingsForm({ data, accountId, update }: Props) {
  const t = useTranslations('US_MAIL_FORWARD')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const schema = useMemo(() => createForwardSchema(t), [t])

  const form = useForm<ForwardFormValues>({
    resolver: zodResolver(schema),
    defaultValues: mapMailForwardToFormValues(data ?? createEmptyForward()),
    mode: 'onChange',
  })

  const { control, reset } = form

  useEffect(() => {
    if (data) {
      reset(mapMailForwardToFormValues(data))
    }
  }, [data, reset])

  const enabled = useWatch({ control, name: 'enabled' })
  const { fields, remove, insert } = useFieldArray({ control, name: 'emails' })
  const { isDirty, isSubmitting, isSubmitted, errors } = form.formState
  // Shown once a save was tried, not as soon as forwarding is turned on.
  const addressesError = isSubmitted
    ? (errors.emails?.message ?? errors.emails?.root?.message)
    : undefined

  async function onSubmit(values: ForwardFormValues) {
    try {
      const saved = await update({
        accountId,
        forward: mapFormValuesToMailForward(values),
      }).unwrap()
      reset(mapMailForwardToFormValues(saved))
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  function handleAdd(value: string): boolean {
    if (fields.length >= MAX_FORWARD_ADDRESSES) return false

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
            label={t('labels.transfer_incoming.string')}
            description={t('description.transfer_incoming.string')}
          />
        </div>

        {enabled ? (
          <SettingsSection title={t('sections.addresses.string')}>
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
                    <ForwardEmailInput
                      name="email"
                      tags={fields}
                      value={field.value}
                      onChange={field.onChange}
                      remove={remove}
                      handleAdd={handleAdd}
                      placeholder={t('placeholders.email.string')}
                      errors={errors}
                      maxTags={MAX_FORWARD_ADDRESSES}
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
            <SettingsSwitchField
              control={control}
              name="alwaysSend"
              label={t('labels.always_forward.string')}
              description={t('tooltip.always_forward.string')}
            />
            <SettingsSwitchField
              control={control}
              name="keepCopy"
              label={t('labels.keep_copy.string')}
              description={t('tooltip.keep_copy.string')}
            />
          </SettingsSection>
        ) : null}

        <SettingsFormActionBar
          visible={isDirty || isSubmitting}
          hint={settingsT('unsaved_changes.string')}
          onReset={() =>
            reset(mapMailForwardToFormValues(data ?? createEmptyForward()))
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

export default memo(MailForwardSettingsForm)
