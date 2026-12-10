import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import type {
  UserMailCategory,
  UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import type React from 'react'
import { lazy } from 'react'

interface Props {
  data: UserPreferences | undefined
  update: (data: UserMailCategory) => Promise<unknown>
}

// Lazy load the mail labels form component
const LazyMailCategoriesFormCore = lazy(
  () => import('./mail-categories-form-core')
)

export const MAIL_CATEGORIES_SKELETON_SECTIONS = [4]

const LazyMailCategoriesForm: React.FC<Props> = (props) => (
  <LazyWrapper
    fallback={
      <SettingsSectionsSkeleton sections={MAIL_CATEGORIES_SKELETON_SECTIONS} />
    }
  >
    <LazyMailCategoriesFormCore {...props} />
  </LazyWrapper>
)

export { LazyMailCategoriesForm as MailCategoriesSettingsForm }
export default LazyMailCategoriesForm
