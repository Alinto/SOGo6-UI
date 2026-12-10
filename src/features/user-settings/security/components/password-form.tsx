import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import { lazy } from 'react'

// Lazy load the password form component
const LazyPasswordFormCore = lazy(() => import('./password-form-core'))

const LazyPasswordForm = () => (
  <LazyWrapper fallback={<SettingsSectionsSkeleton sections={[4]} />}>
    <LazyPasswordFormCore />
  </LazyWrapper>
)

export default LazyPasswordForm
