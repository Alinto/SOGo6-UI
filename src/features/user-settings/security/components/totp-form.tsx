import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import type {
  UserPreferences,
  UserSecurity,
} from '@/features/user-settings/store/user-preferences-api-types'
import type React from 'react'
import { lazy } from 'react'

interface Props {
  data: UserPreferences | undefined
  update: (data: UserSecurity) => Promise<unknown>
}

// Lazy load the totp form component
const LazyTotpFormCore = lazy(() => import('./totp-form-core'))

const LazyTotpForm: React.FC<Props> = (props) => (
  <LazyWrapper fallback={<SettingsSectionsSkeleton sections={[1]} />}>
    <LazyTotpFormCore {...props} />
  </LazyWrapper>
)

export { LazyTotpForm as TotpSettingsForm }
export default LazyTotpForm
