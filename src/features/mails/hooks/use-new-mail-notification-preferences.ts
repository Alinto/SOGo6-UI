'use client'

import {
  DEFAULT_NEW_MAIL_NOTIFICATION_PREFERENCES,
  getNewMailNotificationPreferences,
  subscribeNewMailNotificationPreferences,
} from '@/features/mails/utils/new-mail-notification-preferences'
import { useSyncExternalStore } from 'react'

export function useNewMailNotificationPreferences() {
  return useSyncExternalStore(
    subscribeNewMailNotificationPreferences,
    getNewMailNotificationPreferences,
    () => DEFAULT_NEW_MAIL_NOTIFICATION_PREFERENCES
  )
}
