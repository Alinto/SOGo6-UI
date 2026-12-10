'use client'

import { Form } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import QRCode from '@/components/ui/qrcode'
import { SettingsSwitchField } from '@/features/user-settings/components/settings-field-row'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import type {
  UserPreferences,
  UserSecurity,
} from '@/features/user-settings/store/user-preferences-api-types'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useId } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import {
  mapApiToSecuritySettings,
  mapSecuritySettingsToApi,
} from '../store/security-utils'
import { schema } from './totp-schema'

type TotpFormValues = z.infer<typeof schema>

interface Props {
  data: UserPreferences | undefined
  /** Saves the settings; rejects when the server refuses them. */
  update: (data: UserSecurity) => Promise<unknown>
}

function TotpSettingsForm({ data, update }: Props) {
  const t = useTranslations('US_SECURITY')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const codeId = useId()
  const codeDescriptionId = useId()

  const form = useForm<TotpFormValues>({
    resolver: zodResolver(schema),
    defaultValues: data ? mapApiToSecuritySettings(data) : undefined,
  })
  const { control, reset } = form

  useEffect(() => {
    if (data) {
      reset(mapApiToSecuritySettings(data))
    }
  }, [data, reset])

  async function onSubmit(values: TotpFormValues) {
    try {
      await update(mapSecuritySettingsToApi(values))
      reset(values)
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  const totp = useWatch({ control, name: 'totp' })
  const { isDirty, isSubmitting } = form.formState

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <SettingsSection title={t('sections.two_factor.string')}>
          <SettingsSwitchField
            control={control}
            name="totp"
            label={t('totp.title.string')}
            description={t('totp.description.string')}
          />
          {totp ? (
            <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-5">
              <div
                role="img"
                aria-label={t('totp.qr_code.string')}
                className="shrink-0 self-center overflow-hidden rounded-lg border sm:self-auto"
              >
                <QRCode text="https://github.com/Alinto/" />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <Label htmlFor={codeId}>
                  {t('totp.verification_code.title.string')}
                </Label>
                <p
                  id={codeDescriptionId}
                  className="text-muted-foreground text-sm"
                >
                  {t('totp.verification_code.description.string')}
                </p>
                <Input
                  id={codeId}
                  aria-describedby={codeDescriptionId}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className="sm:w-60"
                />
              </div>
            </div>
          ) : null}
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

export default memo(TotpSettingsForm)
