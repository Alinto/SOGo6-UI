import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import type {
  UserCalendarCategory,
  UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import type React from 'react'
import { lazy } from 'react'

interface Props {
  data: UserPreferences | undefined
  update: (data: UserCalendarCategory) => Promise<unknown>
}

// Lazy load the calendar labels form component
const LazyCalendarCategoriesFormCore = lazy(
  () => import('./calendar-categories-form-core')
)

export const CALENDAR_CATEGORIES_SKELETON_SECTIONS = [4]

const LazyCalendarCategoriesForm: React.FC<Props> = (props) => (
  <LazyWrapper
    fallback={
      <SettingsSectionsSkeleton
        sections={CALENDAR_CATEGORIES_SKELETON_SECTIONS}
      />
    }
  >
    <LazyCalendarCategoriesFormCore {...props} />
  </LazyWrapper>
)

export { LazyCalendarCategoriesForm as CalendarsCategoriesSettingsForm }
export default LazyCalendarCategoriesForm
