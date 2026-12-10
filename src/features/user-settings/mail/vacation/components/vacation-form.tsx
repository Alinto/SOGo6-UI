import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import type React from 'react'
import { lazy } from 'react'
import type { MailVacation } from '../mail-vacation-types'
import type { useUpdateMailVacationSettingsMutation } from '../store/mail-vacation-settings-api'

interface Props {
  data: MailVacation | undefined
  accountId: string
  timezone?: string
  vacationAllowResponseAlways: boolean
  update: ReturnType<typeof useUpdateMailVacationSettingsMutation>[0]
}

const LazyVacationFormCore = lazy(() => import('./vacation-form-core'))

// Master switch, auto reply, schedule and options cards
export const VACATION_SKELETON_SECTIONS = [1, 2, 3, 2]

const MailVacationSettingsForm: React.FC<Props> = (props) => (
  <LazyWrapper
    fallback={
      <SettingsSectionsSkeleton sections={VACATION_SKELETON_SECTIONS} />
    }
  >
    <LazyVacationFormCore {...props} />
  </LazyWrapper>
)

export default MailVacationSettingsForm
