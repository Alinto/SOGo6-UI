import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import type {
  UserMailGeneral,
  UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import type React from 'react'
import { lazy } from 'react'

interface Props {
  data: UserPreferences | undefined
  update: (data: UserMailGeneral) => Promise<unknown>
}

// Lazy load the mail general form component
const LazyMailGeneralFormCore = lazy(() => import('./mail-general-form-core'))

export const MAIL_GENERAL_SKELETON_SECTIONS = [6, 4, 2, 4]

const LazyMailGeneralForm: React.FC<Props> = (props) => (
  <LazyWrapper
    fallback={
      <SettingsSectionsSkeleton sections={MAIL_GENERAL_SKELETON_SECTIONS} />
    }
  >
    <LazyMailGeneralFormCore {...props} />
  </LazyWrapper>
)

export { LazyMailGeneralForm as GeneralSettingsForm }
export default LazyMailGeneralForm
