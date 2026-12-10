'use client'

import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField } from '@/components/ui/form'
import { PasswordInput } from '@/components/ui/inputs/input-password'
import { SettingsFieldRow } from '@/features/user-settings/components/settings-field-row'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { defaultValues, schema } from './password-schema'

type PasswordFormValues = z.infer<typeof schema>

const FIELDS = [
  { name: 'password', label: 'current', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'new', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'confirm', autoComplete: 'new-password' },
] as const

/*
 * Changing the password is an action, not a preference: this form has its own
 * button and stays out of the page's save bar.
 */
function PasswordForm() {
  const t = useTranslations('FORM_PASSWORD')
  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  function onSubmit(_values: PasswordFormValues) {
    // TODO: wire to password change API when available
  }

  const { isDirty, isSubmitting } = form.formState
  const labels = {
    current: t('current.string'),
    new: t('new.string'),
    confirm: t('confirm.string'),
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <SettingsSection
          title={t('title.string')}
          description={t('description.string')}
        >
          {FIELDS.map(({ name, label, autoComplete }) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <SettingsFieldRow
                  label={labels[label]}
                  controlClassName="sm:w-60"
                >
                  <FormControl>
                    <PasswordInput {...field} autoComplete={autoComplete} />
                  </FormControl>
                </SettingsFieldRow>
              )}
            />
          ))}
          <div className="flex justify-end px-4 py-3 sm:px-5">
            <Button
              type="submit"
              size="sm"
              disabled={!isDirty || isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              {t('submit.string')}
            </Button>
          </div>
        </SettingsSection>
      </form>
    </Form>
  )
}

export default memo(PasswordForm)
