import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import type React from 'react'
import { lazy } from 'react'
import type { MailNotification } from '../mail-notifications-type'
import type { useUpdateMailNotificationSettingsMutation } from '../store/mail-notifications-settings-api'

interface Props {
  data: MailNotification | undefined
  accountId: string
  update: ReturnType<typeof useUpdateMailNotificationSettingsMutation>[0]
}

// Master switch card, then the recipients and message card
export const NOTIFICATIONS_SKELETON_SECTIONS = [1, 2]

const LazyNotificationsFormCore = lazy(
  () => import('./notifications-form-core')
)

const LazyNotificationsForm: React.FC<Props> = (props) => (
  <LazyWrapper
    fallback={
      <SettingsSectionsSkeleton sections={NOTIFICATIONS_SKELETON_SECTIONS} />
    }
  >
    <LazyNotificationsFormCore {...props} />
  </LazyWrapper>
)

export default LazyNotificationsForm
