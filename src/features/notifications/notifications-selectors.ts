import type { Notification } from './notifications-types'

interface NotificationsState {
  items: Notification[]
}

export const selectAllNotifications = (state: { notifications: NotificationsState }) =>
  state.notifications.items
