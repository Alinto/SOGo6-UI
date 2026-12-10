import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import type {
  UserContactPreferences,
  UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import type React from 'react'
import { lazy } from 'react'

interface Props {
  data: UserPreferences | undefined
  update: (data: UserContactPreferences) => Promise<unknown>
}

// Lazy load the address books form component
const LazyAddressBooksFormCore = lazy(() => import('./address-books-form-core'))

export const ADDRESS_BOOKS_SKELETON_SECTIONS = [1, 4]

const LazyAddressBooksForm: React.FC<Props> = (props) => (
  <LazyWrapper
    fallback={
      <SettingsSectionsSkeleton sections={ADDRESS_BOOKS_SKELETON_SECTIONS} />
    }
  >
    <LazyAddressBooksFormCore {...props} />
  </LazyWrapper>
)

export default LazyAddressBooksForm
