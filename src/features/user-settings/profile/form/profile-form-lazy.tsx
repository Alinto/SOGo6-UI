'use client'

import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import type React from 'react'
import { lazy } from 'react'

// Lazy load the profile form component
const LazyProfileFormCore = lazy(() => import('./profile-form-core'))

/** Rows of the "Personal information" and "Sending identities" cards. */
export const PROFILE_SKELETON_SECTIONS = [4, 1]

const LazyProfileForm: React.FC = () => (
  <LazyWrapper
    fallback={<SettingsSectionsSkeleton sections={PROFILE_SKELETON_SECTIONS} />}
  >
    <LazyProfileFormCore />
  </LazyWrapper>
)

export default LazyProfileForm
