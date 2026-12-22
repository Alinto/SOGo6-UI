'use client'

import { Button } from '@/components/ui/button'
import { FormControl, FormField } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  IdentityCard,
  SignaturesSection,
} from '@/features/user-settings/components/identity-card'
import { emptyIdentity } from '@/features/user-settings/components/identity-fields'
import {
  SettingsFieldRow,
  SettingsSelectField,
  SettingsSwitchField,
} from '@/features/user-settings/components/settings-field-row'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import {
  AUTHMECH_LOGIN,
  AUTHMECH_PLAIN,
  SOCKET_ENC_EXPLICIT_TLS,
  SOCKET_ENC_IMPLICIT_TLS,
  SOCKET_ENC_PLAIN,
} from '@/features/user-settings/mail/external-accounts/store/mailboxes-api-types'
import type { MailboxSettings } from '@/features/user-settings/mail/external-accounts/store/mailboxes-form-types'
import { useAnnounceRemoved } from '@/hooks/use-announce-removed'
import { useListFocus } from '@/hooks/use-list-focus'
import { Eye, EyeOff, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useState } from 'react'
import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form'
import {
  FAKE_PASSWORD_SENTINEL,
  MAIL_OUTGOING,
  MAIL_SERVER,
  MODE_CREATE,
  MODE_EDIT,
} from '../external-accounts-utils'
import { schemaType } from './external-accounts-schema'

interface ExternalAccountSettingsTabProps {
  form: UseFormReturn<schemaType>
  mode: typeof MODE_EDIT | typeof MODE_CREATE
  mailboxData?: MailboxSettings
}

const ENCRYPTION_OPTIONS = [
  SOCKET_ENC_EXPLICIT_TLS,
  SOCKET_ENC_IMPLICIT_TLS,
  SOCKET_ENC_PLAIN,
].map((value) => ({ value, label: value }))

const AUTH_MECH_OPTIONS = [AUTHMECH_PLAIN, AUTHMECH_LOGIN].map((value) => ({
  value,
  label: value,
}))

// ---------------------------------------------------------------------------
// ServerSection — one card for the IMAP or the SMTP server
// ---------------------------------------------------------------------------
interface ServerSectionProps {
  form: UseFormReturn<schemaType>
  prefix: typeof MAIL_SERVER | typeof MAIL_OUTGOING
  title: string
  isEdit: boolean
  /** SMTP in create mode: reuse the IMAP password. */
  sameAsIncoming?: boolean
  onSameAsIncomingChange?: (checked: boolean) => void
}

function ServerSection({
  form,
  prefix,
  title,
  isEdit,
  sameAsIncoming,
  onSameAsIncomingChange,
}: ServerSectionProps) {
  const t = useTranslations('US_MAIL_EXTERNAL_ACCOUNTS')
  const [showPassword, setShowPassword] = useState(false)
  const sameAsIncomingId = useId()
  const isImap = prefix === MAIL_SERVER

  return (
    <SettingsSection title={title}>
      <FormField
        control={form.control}
        name={`${prefix}.server`}
        render={({ field }) => (
          <SettingsFieldRow
            label={t('labels.server.string')}
            controlClassName="sm:w-60"
          >
            <FormControl>
              <Input
                {...field}
                type="text"
                autoComplete="off"
                placeholder={isImap ? 'imap.example.com' : 'smtp.example.com'}
              />
            </FormControl>
          </SettingsFieldRow>
        )}
      />
      <FormField
        control={form.control}
        name={`${prefix}.port`}
        render={({ field }) => (
          <SettingsFieldRow label={t('labels.port.string')} layout="compact">
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ''}
                type="number"
                inputMode="numeric"
                min={1}
                max={65535}
                placeholder={isImap ? '993' : '587'}
                className="w-24"
                onChange={(e) =>
                  field.onChange(
                    e.target.value === '' ? undefined : Number(e.target.value)
                  )
                }
              />
            </FormControl>
          </SettingsFieldRow>
        )}
      />
      <SettingsSelectField
        control={form.control}
        name={`${prefix}.encryption`}
        label={t('labels.encryption.string')}
        options={ENCRYPTION_OPTIONS}
      />
      <SettingsSelectField
        control={form.control}
        name={`${prefix}.auth_mech`}
        label={t('labels.authType.string')}
        options={AUTH_MECH_OPTIONS}
      />
      <FormField
        control={form.control}
        name={`${prefix}.username`}
        render={({ field }) => (
          <SettingsFieldRow
            label={t('labels.username.string')}
            controlClassName="sm:w-60"
          >
            <FormControl>
              <Input
                {...field}
                type="text"
                autoComplete="off"
                placeholder="user@example.com"
              />
            </FormControl>
          </SettingsFieldRow>
        )}
      />
      {onSameAsIncomingChange ? (
        <div className="flex flex-row items-center justify-between gap-4 px-4 py-4 sm:gap-8 sm:px-5">
          <Label htmlFor={sameAsIncomingId} className="leading-snug">
            {t('labels.sameAsIncoming')}
          </Label>
          <Switch
            id={sameAsIncomingId}
            checked={!!sameAsIncoming}
            onCheckedChange={onSameAsIncomingChange}
          />
        </div>
      ) : null}
      <FormField
        control={form.control}
        name={`${prefix}.password`}
        render={({ field }) => {
          // The sentinel stands for the stored password: it is never shown.
          // Focusing the field clears it; leaving it empty restores it.
          const value = field.value ?? ''
          const isSentinel = isEdit && value === FAKE_PASSWORD_SENTINEL
          const canToggle = !isSentinel && value !== ''
          return (
            <SettingsFieldRow
              label={t('labels.password.string')}
              controlClassName="sm:w-60"
            >
              <div className="relative w-full">
                <FormControl>
                  <Input
                    ref={field.ref}
                    name={field.name}
                    value={isSentinel ? '' : value}
                    onChange={(e) => field.onChange(e.target.value)}
                    onFocus={() => {
                      if (isSentinel) field.onChange('')
                    }}
                    onBlur={() => {
                      if (isEdit && value === '') {
                        field.onChange(FAKE_PASSWORD_SENTINEL)
                      }
                      field.onBlur()
                    }}
                    type={canToggle && showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    disabled={!!sameAsIncoming}
                    className="pr-10"
                  />
                </FormControl>
                {canToggle && !sameAsIncoming ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground absolute top-0 right-0 h-full"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword
                        ? t('aria.hide_password.string')
                        : t('aria.show_password.string')
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                ) : null}
              </div>
            </SettingsFieldRow>
          )
        }}
      />
    </SettingsSection>
  )
}

// ---------------------------------------------------------------------------
// ReceiptsSection — master switch, then one policy per case
// ---------------------------------------------------------------------------
function ReceiptsSection({ form }: { form: UseFormReturn<schemaType> }) {
  const t = useTranslations('US_MAIL_EXTERNAL_ACCOUNTS')
  const enabled = useWatch({ control: form.control, name: 'receipts.enabled' })

  const policyOptions = [
    { value: 'never', label: t('labels.receipts.never') },
    { value: 'always', label: t('labels.receipts.always') },
    { value: 'ask', label: t('labels.receipts.ask') },
  ]

  return (
    <SettingsSection
      title={t('sections.receipts.string')}
      description={t('sections.receipts.description')}
    >
      <SettingsSwitchField
        control={form.control}
        name="receipts.enabled"
        label={t('labels.receipts.allowSome')}
      />
      {enabled ? (
        <>
          <SettingsSelectField
            control={form.control}
            name="receipts.not_to_cc"
            label={t('labels.receipts.notToCc')}
            options={policyOptions}
          />
          <SettingsSelectField
            control={form.control}
            name="receipts.outside_domain"
            label={t('labels.receipts.outsideDomain')}
            options={policyOptions}
          />
          <SettingsSelectField
            control={form.control}
            name="receipts.other"
            label={t('labels.receipts.other')}
            options={policyOptions}
          />
        </>
      ) : null}
    </SettingsSection>
  )
}

// ---------------------------------------------------------------------------
// ExternalAccountSettingsTab — the cards of the account form
// ---------------------------------------------------------------------------
function ExternalAccountSettingsTab({
  form,
  mode,
  mailboxData,
}: ExternalAccountSettingsTabProps) {
  const t = useTranslations('US_MAIL_EXTERNAL_ACCOUNTS')
  const t_identities = useTranslations('IDENTITY_COMPONENT')
  const [smtpSameAsImap, setSmtpSameAsImap] = useState(false)
  const [collapsedIdentities, setCollapsedIdentities] = useState<
    Record<number, boolean>
  >({})

  const isEdit = mode === MODE_EDIT && !!mailboxData

  const {
    fields: identityFields,
    append: appendIdentity,
    remove: removeIdentity,
  } = useFieldArray({ control: form.control, name: 'identities' })

  // "Same as incoming": keep the SMTP password in sync with the IMAP one
  const imapPassword = useWatch({
    control: form.control,
    name: 'mail_server.password',
  })

  useEffect(() => {
    if (!smtpSameAsImap) return
    form.setValue('mail_outgoing.password', imapPassword, { shouldDirty: true })
  }, [smtpSameAsImap, imapPassword, form])

  const handleSameAsImapChange = (checked: boolean) => {
    setSmtpSameAsImap(checked)
    form.setValue(
      'mail_outgoing.password',
      checked ? imapPassword : isEdit ? FAKE_PASSWORD_SENTINEL : '',
      { shouldDirty: true }
    )
  }

  // Ensure at least one identity is always default
  const identityValues = useWatch({ control: form.control, name: 'identities' })
  const hasDefault = identityValues?.some((id) => id.isDefault)

  useEffect(() => {
    if (!hasDefault && identityValues?.length > 0) {
      form.setValue('identities.0.isDefault', true, { shouldDirty: true })
    }
  }, [hasDefault, identityValues, form])

  // Remove identity — keep at least one; re-promote default if needed
  const announceRemoved = useAnnounceRemoved()
  const identityListRef = useListFocus<HTMLUListElement>()
  const handleRemoveIdentity = (i: number) => {
    if (identityFields.length <= 1) return
    const removed = form.getValues(`identities.${i}`)
    announceRemoved(removed?.name || removed?.mail)
    const wasDefault = form.getValues(`identities.${i}.isDefault`)
    removeIdentity(i)
    if (wasDefault) {
      setTimeout(() => {
        form.setValue('identities.0.isDefault', true, { shouldDirty: true })
      }, 0)
    }
  }

  // Set default — uncheck all others, check the target
  const handleSetDefault = (i: number) => {
    identityFields.forEach((_, index) => {
      form.setValue(`identities.${index}.isDefault`, index === i, {
        shouldDirty: true,
      })
    })
  }

  return (
    <div className="space-y-8">
      {/* Account name — create mode only */}
      {!isEdit && (
        <SettingsSection title={t('sections.account.string')}>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <SettingsFieldRow
                label={t('labels.name')}
                controlClassName="sm:w-60"
              >
                <FormControl>
                  <Input
                    {...field}
                    type="text"
                    autoComplete="off"
                    placeholder={t('placeholders.nameAccount')}
                  />
                </FormControl>
              </SettingsFieldRow>
            )}
          />
        </SettingsSection>
      )}

      <ServerSection
        form={form}
        prefix={MAIL_SERVER}
        title={t('sections.imap.string')}
        isEdit={isEdit}
      />

      <ServerSection
        form={form}
        prefix={MAIL_OUTGOING}
        title={t('sections.smtp.string')}
        isEdit={isEdit}
        sameAsIncoming={smtpSameAsImap}
        onSameAsIncomingChange={
          mode === MODE_CREATE ? handleSameAsImapChange : undefined
        }
      />

      <SettingsSection
        title={t('sections.identity.string')}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => appendIdentity(emptyIdentity)}
          >
            <Plus className="h-4 w-4" />
            {t_identities('labels.addIdentity')}
          </Button>
        }
      >
        <ul ref={identityListRef} className="divide-y">
          {identityFields.map((identityField, i) => (
            <li
              key={identityField.id}
              data-focus-item={identityField.id}
              className="p-3 sm:p-4"
            >
              <IdentityCard
                form={form}
                index={i}
                identityCount={identityFields.length}
                isCollapsed={!!collapsedIdentities[i]}
                onToggleCollapse={() =>
                  setCollapsedIdentities((prev) => ({
                    ...prev,
                    [i]: !prev[i],
                  }))
                }
                onSetDefault={() => handleSetDefault(i)}
                onRemove={() => handleRemoveIdentity(i)}
              >
                <SignaturesSection form={form} identityIndex={i} />
              </IdentityCard>
            </li>
          ))}
        </ul>
      </SettingsSection>

      <ReceiptsSection form={form} />
    </div>
  )
}

export default ExternalAccountSettingsTab

// ---------------------------------------------------------------------------
// Utility — strip unchanged sentinel passwords before submitting a PATCH
// ---------------------------------------------------------------------------

/**
 * Call this on your form values before sending them to the PATCH endpoint.
 * Any password field still holding the sentinel (user never touched it) is
 * omitted so the API doesn't overwrite the stored credential.
 *
 * Usage:
 *   const payload = stripUnchangedPasswords(form.getValues())
 *   await patchMailbox(mailboxId, payload)
 */
export function stripUnchangedPasswords(values: schemaType): schemaType {
  const out = structuredClone(values) as Record<string, unknown>

  for (const key of [MAIL_SERVER, MAIL_OUTGOING] as const) {
    const section = out[key] as Record<string, unknown> | undefined
    if (section?.['password'] === FAKE_PASSWORD_SENTINEL) {
      delete section['password']
    }
  }

  return out as schemaType
}
