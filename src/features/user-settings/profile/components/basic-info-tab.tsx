'use client'

import {
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import SelectForm from '@/components/ui/forms/select-form'
import { ProfileAvatar } from '@/features/user-profile/components/profile-avatar'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { UseFormReturn } from 'react-hook-form'
import {
  PP_DEFAULT,
  PP_GRAVATAR,
  PP_LIBRAVATAR,
  PP_USERSOURCE,
} from '../../store/user-preferences-api-types'
import { ProfileFormData } from '../form/profile-schema'

interface BasicInfoTabProps {
  form: UseFormReturn<ProfileFormData>
}

interface InfoRowProps {
  label: string
  children: ReactNode
}

/** A read-only detail: label on the left, value on the right. */
function InfoRow({ label, children }: InfoRowProps) {
  return (
    <div className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-8 sm:px-5">
      <dt className="text-sm font-medium">{label}</dt>
      <dd className="text-muted-foreground min-w-0 text-sm break-words sm:text-right">
        {children}
      </dd>
    </div>
  )
}

/** "Personal information" card: picture and account details. */
export function BasicInfoTab({ form }: BasicInfoTabProps) {
  const t = useTranslations('FORM_PROFILE')
  const { control, watch } = form

  const selectedPictureSource = watch('profilePictureSource') || PP_DEFAULT
  const uid = watch('uid')
  const mail = watch('mail')
  const cn = watch('cn')
  const team = watch('team')
  const company = watch('company')
  const aliases = watch('aliases')

  return (
    <SettingsSection
      title={t('sections.personalInfo.string')}
      description={t('sections.personalInfoDescription.string')}
    >
      <FormField
        control={control}
        name="profilePictureSource"
        render={({ field }) => (
          <FormItem className="flex flex-col gap-3 space-y-0 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-5">
            <div className="flex min-w-0 items-center gap-4">
              <ProfileAvatar
                pictureSource={selectedPictureSource}
                email={mail}
                fallbackUsername={cn || 'U'}
                useInitialsFallback={true}
                size="md"
                className="shrink-0"
              />
              <div className="min-w-0 space-y-1">
                <FormLabel className="leading-snug">
                  {t('profilePictureSource.title')}
                </FormLabel>
                <FormDescription className="text-sm">
                  {t('profilePictureSource.description')}
                </FormDescription>
                <FormMessage />
              </div>
            </div>
            <div className="shrink-0 sm:w-60">
              <SelectForm
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  {
                    value: PP_DEFAULT,
                    label: t('profilePictureSource.useDefault'),
                  },
                  {
                    value: PP_GRAVATAR,
                    label: t('profilePictureSource.useGravatar'),
                  },
                  {
                    value: PP_LIBRAVATAR,
                    label: t('profilePictureSource.useLibravatar'),
                  },
                  {
                    value: PP_USERSOURCE,
                    label: t('profilePictureSource.useCustom'),
                  },
                ]}
              />
            </div>
          </FormItem>
        )}
      />
      <dl className="divide-y">
        <InfoRow label={t('basicInfo.fullName')}>{cn || '—'}</InfoRow>
        <InfoRow label={t('basicInfo.email')}>{mail || '—'}</InfoRow>
        <InfoRow label={t('basicInfo.uid')}>{uid || '—'}</InfoRow>
        {aliases && aliases.length > 0 ? (
          <InfoRow label={t('basicInfo.aliases')}>
            <ul>
              {aliases.map((alias) => (
                <li key={alias}>{alias}</li>
              ))}
            </ul>
          </InfoRow>
        ) : null}
        {team ? <InfoRow label={t('extraInfo.team')}>{team}</InfoRow> : null}
        {company ? (
          <InfoRow label={t('extraInfo.company')}>{company}</InfoRow>
        ) : null}
      </dl>
    </SettingsSection>
  )
}
