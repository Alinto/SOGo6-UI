import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import type {
  UserCalendarGeneral,
  UserPreferences,
} from '@/features/user-settings/store/user-preferences-api-types'
import type React from 'react'
import { lazy } from 'react'

interface Props {
  data: UserPreferences | undefined
  update: (data: UserCalendarGeneral) => Promise<unknown>
}

// Lazy load the calendar general form component
const LazyCalendarsGeneralFormCore = lazy(
  () => import('./calendar-general-form-core')
)

/** Rows of each card of the form, for its loading skeleton. */
export const CALENDAR_GENERAL_SKELETON_SECTIONS = [5, 4, 3, 2, 2]

const LazyCalendarsGeneralForm: React.FC<Props> = (props) => (
  <LazyWrapper
    fallback={
      <SettingsSectionsSkeleton sections={CALENDAR_GENERAL_SKELETON_SECTIONS} />
    }
  >
    <LazyCalendarsGeneralFormCore {...props} />
  </LazyWrapper>
)

export { LazyCalendarsGeneralForm as CalendarsGeneralSettingsForm }
export default LazyCalendarsGeneralForm
