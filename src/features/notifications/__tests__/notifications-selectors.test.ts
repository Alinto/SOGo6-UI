import { selectAllNotifications } from '../notifications-selectors'
import type { Notification } from '../notifications-types'

describe('notificationsSelectors', () => {
  const mockState = {
    notifications: {
      items: [
        {
          id: '1',
          type: 'success' as const,
          title: 'Success 1',
          message: 'Success Message',
          duration: 3000,
          timestamp: Date.now(),
        },
        {
          id: '2',
          type: 'error' as const,
          title: 'Error 1',
          message: 'Error Message',
          duration: 5000,
          timestamp: Date.now(),
        },
        {
          id: '3',
          type: 'success' as const,
          title: 'Success 2',
          message: 'Another Success',
          duration: 3000,
          timestamp: Date.now(),
        },
        {
          id: '4',
          type: 'info' as const,
          title: 'Info 1',
          message: 'Info Message',
          duration: 4000,
          timestamp: Date.now(),
        },
      ] as Notification[],
    },
  }

  describe('selectAllNotifications', () => {
    it('returns all notifications', () => {
      const result = selectAllNotifications(mockState)
      expect(result).toHaveLength(4)
      expect(result).toEqual(mockState.notifications.items)
    })

    it('returns empty array when no notifications', () => {
      const emptyState = { notifications: { items: [] } }
      const result = selectAllNotifications(emptyState)
      expect(result).toEqual([])
    })
  })
})
