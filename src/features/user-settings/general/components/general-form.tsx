import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import type {
  UserGeneral,
  UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import type React from 'react'
import { lazy } from 'react'

interface Props {
  data: UserPreferences | undefined
  update: (data: UserGeneral) => Promise<unknown>
}

// Lazy load the general form component
const LazyGeneralFormCore = lazy(() => import('./general-form-core'))

/** Rows of each card of the form, for its loading skeleton. */
export const GENERAL_SKELETON_SECTIONS = [2, 3, 3]

const LazyGeneralForm: React.FC<Props> = (props) => (
  <LazyWrapper
    fallback={<SettingsSectionsSkeleton sections={GENERAL_SKELETON_SECTIONS} />}
  >
    <LazyGeneralFormCore {...props} />
  </LazyWrapper>
)

export { LazyGeneralForm as GeneralSettingsForm }
export default LazyGeneralForm
