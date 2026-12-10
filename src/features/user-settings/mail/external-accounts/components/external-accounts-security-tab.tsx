'use client'

import { Button } from '@/components/ui/button'
import { FormControl, FormField } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { SettingsFieldRow } from '@/features/user-settings/components/settings-field-row'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import { Eye, EyeOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import type { Control, UseFormReturn } from 'react-hook-form'
import type { schemaType } from './external-accounts-schema'

/*
 * The S/MIME certificate is not part of the mailbox API yet: these two fields
 * live in the form state only and are not sent by the mappers.
 */
interface CertificateValues {
  certificateFile?: File | null
  certificatePassword?: string
}

interface ImapSecurityTabProps {
  form: UseFormReturn<schemaType>
}

function ImapSecurityTab({ form }: ImapSecurityTabProps) {
  const t = useTranslations('US_MAIL_EXTERNAL_ACCOUNTS')
  const [showCertificatePassword, setShowCertificatePassword] = useState(false)
  const control = form.control as unknown as Control<CertificateValues>

  return (
    <SettingsSection title={t('sections.certificate.string')}>
      <FormField
        control={control}
        name="certificateFile"
        render={({ field: { value, onChange, ...field } }) => (
          <SettingsFieldRow
            label={t('labels.certificateFile.string')}
            description={t('description.certificateFile.string')}
            layout="stacked"
          >
            <FormControl>
              <Input
                {...field}
                type="file"
                accept=".p12,.pfx,.pem,.crt,.cer"
                onChange={(e) => onChange(e.target.files?.[0] ?? null)}
                className="file:bg-primary file:text-primary-foreground file:hover:bg-primary/90 h-auto cursor-pointer file:mr-4 file:rounded-md file:border-0 file:px-3 file:py-1 file:text-sm file:font-medium"
              />
            </FormControl>
            {value ? (
              <p className="text-muted-foreground mt-2 truncate text-sm">
                {t('labels.selectedFile.string', { name: value.name })}
              </p>
            ) : null}
          </SettingsFieldRow>
        )}
      />
      <FormField
        control={control}
        name="certificatePassword"
        render={({ field }) => (
          <SettingsFieldRow
            label={t('labels.certificatePassword.string')}
            description={t('description.certificatePassword.string')}
            controlClassName="sm:w-60"
          >
            <div className="relative w-full">
              <FormControl>
                <Input
                  {...field}
                  value={field.value ?? ''}
                  type={showCertificatePassword ? 'text' : 'password'}
                  placeholder={t('placeholders.certificatePassword.string')}
                  autoComplete="off"
                  className="pr-10"
                />
              </FormControl>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-muted-foreground absolute top-0 right-0 h-full"
                onClick={() => setShowCertificatePassword((v) => !v)}
                aria-label={
                  showCertificatePassword
                    ? t('aria.hide_password.string')
                    : t('aria.show_password.string')
                }
              >
                {showCertificatePassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </SettingsFieldRow>
        )}
      />
    </SettingsSection>
  )
}

export default ImapSecurityTab
