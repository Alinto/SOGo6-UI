'use client'

import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import {
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesContactMutation,
} from '@/features/user-settings/store/user-preferences-api'
import type { UserContactPreferences } from '@/features/user-settings/store/user-preferences-api-types'
import { useTranslations } from 'next-intl'
import React, { useCallback } from 'react'
import AddressBooksSettingsForm, {
  ADDRESS_BOOKS_SKELETON_SECTIONS,
} from './components/address-books-form'

const AddressBooksSettings: React.FC = () => {
  const t = useTranslations('US_ADDRESS_BOOKS')
  const settingsT = useTranslations('US_USER_SETTINGS')
  // isLoading, not isFetching: the refetch after a save must not unmount the form
  const { data, error, isLoading } = useGetUserPreferencesQuery()
  const [updateAddressBooks] = useUpdateUserPreferencesContactMutation()

  const save = useCallback(
    (settings: UserContactPreferences) => updateAddressBooks(settings).unwrap(),
    [updateAddressBooks]
  )

  return (
    <SettingsBlock
      description={t('page.description.string')}
      error={error}
      isLoading={isLoading}
      loadFailedMessage={settingsT('errors.load_failed.string')}
      skeleton={
        <SettingsSectionsSkeleton sections={ADDRESS_BOOKS_SKELETON_SECTIONS} />
      }
    >
      <AddressBooksSettingsForm data={data?.data} update={save} />
    </SettingsBlock>
  )
}

export default AddressBooksSettings
