'use client'

import { useProfile } from '@/features/user-profile/hooks/use-profile'
import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import { useTranslations } from 'next-intl'
import ProfileForm, { PROFILE_SKELETON_SECTIONS } from './form/profile-form'

/** Profile section: picture, account details and sending identities. */
export default function ProfileSettings() {
  const t = useTranslations('FORM_PROFILE')
  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { error, isError, isLoading } = useProfile()

  return (
    <SettingsBlock
      description={t('description')}
      error={error ?? (isError || undefined)}
      isLoading={isLoading}
      loadFailedMessage={t('api.load_failed.string')}
      skeleton={
        <SettingsSectionsSkeleton sections={PROFILE_SKELETON_SECTIONS} />
      }
    >
      <ProfileForm />
    </SettingsBlock>
  )
}
