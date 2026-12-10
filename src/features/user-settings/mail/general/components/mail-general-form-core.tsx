'use client'

import { SecondsInput } from '@/components/seconds-input'
import { Form, FormControl, FormField } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  SettingsFieldRow,
  SettingsSelectField,
  SettingsSwitchField,
} from '@/features/user-settings/components/settings-field-row'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import type {
  UserMailGeneral,
  UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { memo, useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import {
  mapApiToMailGeneralSettings,
  mapMailGeneralSettingsToApi,
} from '../../store/mail-utils'
import { schema } from './mail-general-schema'

type MailGeneralFormValues = z.infer<typeof schema>

interface Props {
  data: UserPreferences | undefined
  /** Saves the settings; rejects when the server refuses them. */
  update: (data: UserMailGeneral) => Promise<unknown>
}

function MailGeneralSettingsForm({ data, update }: Props) {
  const t = useTranslations('US_MAIL_GENERAL')
  const settingsT = useTranslations('US_USER_SETTINGS')

  const form = useForm<MailGeneralFormValues>({
    resolver: zodResolver(schema),
    defaultValues: data ? mapApiToMailGeneralSettings(data) : undefined,
  })
  const { control, reset } = form

  useEffect(() => {
    if (data) {
      reset(mapApiToMailGeneralSettings(data))
    }
  }, [data, reset])

  async function onSubmit(values: MailGeneralFormValues) {
    try {
      await update(mapMailGeneralSettingsToApi(values))
      reset(values)
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  const collectUnknownAddresses = useWatch({
    control,
    name: 'collectUnknownAddresses',
  })

  const { isDirty, isSubmitting } = form.formState

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <SettingsSection title={t('sections.reading.string')}>
          <SettingsSwitchField
            control={control}
            name="sortByThreads"
            label={t('sort_messages_by_threads.string')}
          />
          <SettingsSwitchField
            control={control}
            name="countAllUnseen"
            label={t('fetch_count_of_unseen_messages.string')}
            description={t('fetch_count_of_unseen_messages.description.string')}
          />
          <FormField
            control={control}
            name="autoMarkAsReadDelay"
            render={({ field }) => (
              <SettingsFieldRow
                label={t('automatically_mark_messages_as_read.string')}
                description={t(
                  'automatically_mark_messages_as_read.description.string'
                )}
                layout="compact"
              >
                <FormControl>
                  <SecondsInput value={field.value} onChange={field.onChange} />
                </FormControl>
              </SettingsFieldRow>
            )}
          />
          <SettingsSwitchField
            control={control}
            name="hideInlineAttachments"
            label={t('hide_attachments_for_inline_images.string')}
          />
          <SettingsSwitchField
            control={control}
            name="mailAllowReceipt"
            label={t('mail_allow_receipt.string')}
          />
          <SettingsSwitchField
            control={control}
            name="mailfolderSubscribe"
            label={t('mail_folder_subscribe.string')}
            description={t('mail_folder_subscribe.description.string')}
          />
        </SettingsSection>

        <SettingsSection title={t('sections.composing.string')}>
          <SettingsSelectField
            control={control}
            name="composeMailWindow"
            label={t('compose_mail_window.string')}
            options={[
              { value: 'popup', label: t('compose_mail_window.popup.string') },
              {
                value: 'inline',
                label: t('compose_mail_window.inline.string'),
              },
            ]}
          />
          <SettingsSelectField
            control={control}
            name="composeIn"
            label={t('compose_message_in.string')}
            options={[
              { value: 'html', label: t('compose_message_in.html.string') },
              { value: 'text', label: t('compose_message_in.text.string') },
            ]}
          />
          <SettingsSelectField
            control={control}
            name="attachmentPosition"
            label={t('attachment_position.title.string')}
            options={[
              { value: 'above', label: t('attachment_position.above.string') },
              { value: 'below', label: t('attachment_position.below.string') },
            ]}
          />
          <SettingsSwitchField
            control={control}
            name="collectUnknownAddresses"
            label={t('collect_unknown_addresses.string')}
            description={t('collect_unknown_addresses.description.string')}
          />
          {collectUnknownAddresses ? (
            <FormField
              control={control}
              name="collectUnknownAddressbookName"
              render={({ field }) => (
                <SettingsFieldRow
                  label={t('collect_unknown_addressbook_name.string')}
                  controlClassName="sm:w-60"
                >
                  <FormControl>
                    <Input {...field} type="text" />
                  </FormControl>
                </SettingsFieldRow>
              )}
            />
          ) : null}
        </SettingsSection>

        <SettingsSection title={t('sections.replies.string')}>
          <SettingsSelectField
            control={control}
            name="startReply"
            label={t('start_reply.title.string')}
            options={[
              { value: 'above', label: t('start_reply.to_above.string') },
              { value: 'below', label: t('start_reply.to_below.string') },
            ]}
          />
          <SettingsSelectField
            control={control}
            name="forwardMessages"
            label={t('forward_messages.title.string')}
            options={[
              {
                value: 'inline',
                label: t('forward_messages.as_inline.string'),
              },
              {
                value: 'attachment',
                label: t('forward_messages.as_attachment.string'),
              },
            ]}
          />
        </SettingsSection>

        <SettingsSection title={t('sections.signature.string')}>
          <SettingsSelectField
            control={control}
            name="placeSignature"
            label={t('place_signature.title.string')}
            options={[
              { value: 'above', label: t('place_signature.above.string') },
              { value: 'below', label: t('place_signature.below.string') },
            ]}
          />
          <SettingsSwitchField
            control={control}
            name="signOnNew"
            label={t('sign_on.new.string')}
          />
          <SettingsSwitchField
            control={control}
            name="signOnReply"
            label={t('sign_on.reply.string')}
          />
          <SettingsSwitchField
            control={control}
            name="signOnForward"
            label={t('sign_on.forward.string')}
          />
        </SettingsSection>

        <SettingsFormActionBar
          visible={isDirty || isSubmitting}
          hint={settingsT('unsaved_changes.string')}
          onReset={() => reset()}
          disableReset={isSubmitting}
          disableSubmit={isSubmitting}
          isLoading={isSubmitting}
          resetLabel={settingsT('actions.discard.string')}
          submitLabel={settingsT('actions.save.string')}
        />
      </form>
    </Form>
  )
}

export default memo(MailGeneralSettingsForm)
