'use client'

import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField } from '@/components/ui/form'
import { PasswordInput } from '@/components/ui/inputs/input-password'
import Spinner from '@/components/ui/spinner'
import { useProfile } from '@/features/user-profile'
import { SettingsFieldRow } from '@/features/user-settings/components/settings-field-row'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { memo, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { parsePasswordError } from '../password-errors'
import { getPasswordPolicy, getPolicyRules } from '../password-policy'
import { useChangePasswordMutation } from '../store/password-api'
import {
  buildPasswordSchema,
  defaultValues,
  type PasswordFormValues,
} from './password-schema'
import { usePasswordMessages } from './use-password-messages'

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
  const { user, uiSettings } = useProfile()
  const [changePassword] = useChangePasswordMutation()

  const policy = useMemo(() => getPasswordPolicy(uiSettings), [uiSettings])
  const messages = usePasswordMessages(policy)
  const schema = useMemo(
    () => buildPasswordSchema(policy, messages),
    [policy, messages]
  )
  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  async function onSubmit(values: PasswordFormValues) {
    try {
      await changePassword({
        password: values.password,
        new_password: values.newPassword,
      }).unwrap()
    } catch (error) {
      const refusal = parsePasswordError(error)
      const message = messages.error(refusal)
      if (refusal.field === 'root') form.setError('root', { message })
      else form.setError(refusal.field, { message }, { shouldFocus: true })
      return
    }
    form.reset(defaultValues)
    toast.success(t('success.string'))
  }

  const { isDirty, isSubmitting, errors } = form.formState
  const labels = {
    current: t('current.string'),
    new: t('new.string'),
    confirm: t('confirm.string'),
  }
  const rules = policy ? messages.policy(getPolicyRules(policy)) : undefined

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {/* Tells password managers which account to update */}
        <input
          type="text"
          autoComplete="username"
          value={user?.uid ?? ''}
          readOnly
          hidden
        />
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
                  description={name === 'newPassword' ? rules : undefined}
                  controlClassName="sm:w-60"
                >
                  <FormControl>
                    {/* Not disabled while sending: the field would lose the focus */}
                    <PasswordInput
                      {...field}
                      autoComplete={autoComplete}
                      readOnly={isSubmitting}
                    />
                  </FormControl>
                </SettingsFieldRow>
              )}
            />
          ))}
          <div className="flex flex-wrap items-center justify-end gap-3 px-4 py-3 sm:px-5">
            {errors.root?.message ? (
              <p role="alert" className="text-destructive mr-auto text-sm">
                {errors.root.message}
              </p>
            ) : null}
            <Button
              type="submit"
              size="sm"
              disabled={!isDirty || isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? <Spinner /> : null}
              {t('submit.string')}
            </Button>
          </div>
        </SettingsSection>
      </form>
    </Form>
  )
}

export default memo(PasswordForm)
