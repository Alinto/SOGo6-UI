'use client'

import { Form } from '@/components/ui/form'
import { useProfile } from '@/features/user-profile/hooks/use-profile'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { useUpdateUserMailboxProfileMutation } from '@/features/user-settings/mail/external-accounts/store/mailboxes-api'
import { useUpdateUserPreferencesProfileMutation } from '@/features/user-settings/store/user-preferences-api'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { memo, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { PP_DEFAULT } from '../../store/user-preferences-api-types'
import { BasicInfoTab } from '../components/basic-info-tab'
import { IdentitiesTab } from '../components/identities-tab'
import { createProfileSchema, ProfileFormData } from './profile-schema'

/**
 * Profile form: picture and account details, then the sending identities.
 * The section (index.tsx) shows the loading and error states.
 */
function ProfileFormCore() {
  const formT = useTranslations('FORM_COMMONS')
  const t = useTranslations('FORM_PROFILE')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const { profile, user, mainAccount, uiSettings, preferences } = useProfile()
  const [updateMailboxProfile] = useUpdateUserMailboxProfileMutation()
  const [updatePreferences] = useUpdateUserPreferencesProfileMutation()

  // Create schema with UI config from API
  const schema = createProfileSchema(
    t,
    formT,
    uiSettings,
    mainAccount?.identities
  )

  // Values saved on the server (user is a new object on every render: use
  // its fields as dependencies, so the form is not reset while editing)
  // TODO get data (uid,mail,cn...) from API when available
  const uid = user?.uid
  const email = user?.email
  const cn = user?.cn
  const pictureSource = preferences?.USER_GENERAL?.SOGO_U_PROFILE_PICTURE
  const savedValues = useMemo<ProfileFormData>(
    () => ({
      uid,
      mail: email,
      cn,
      profilePictureSource: pictureSource || PP_DEFAULT,
      company: profile?.company || '',
      team: profile?.team || '',
      aliases: profile?.aliases || [],
      identities: mainAccount?.identities || [
        {
          mail: '',
          name: '',
          replyTo: '',
          isDefault: true,
          signatures: [],
        },
      ],
    }),
    [uid, email, cn, pictureSource, profile, mainAccount]
  )

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    defaultValues: savedValues,
    // Reset the form when the saved data changes
    values: savedValues,
  })
  const { reset } = form

  const { isDirty, isSubmitting } = form.formState

  async function onSubmit(values: ProfileFormData) {
    try {
      // Identities of the main mailbox (id 0), then the profile picture
      await updateMailboxProfile({
        id: '0',
        identities: values.identities,
        _skipNotification: true,
      }).unwrap()
      await updatePreferences({
        SOGO_U_PROFILE_PICTURE: values.profilePictureSource,
      }).unwrap()
      reset(values)
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <BasicInfoTab form={form} />
        <IdentitiesTab form={form} uiConfig={uiSettings} />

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

export default memo(ProfileFormCore)
