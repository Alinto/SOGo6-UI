import type { EventDisplayState } from '@/features/calendars/utils/event-appearance'
import { useTranslations } from 'next-intl'

/** Words for the look of an event; null for an ordinary one. */
export function useEventStateLabel() {
  const t = useTranslations('CALENDARS.eventState')

  return (state: EventDisplayState): string | null => {
    switch (state) {
      case 'cancelled':
        return t('cancelled.string')
      case 'declined':
        return t('declined.string')
      case 'tentative':
        return t('tentative.string')
      case 'unanswered':
        return t('unanswered.string')
      default:
        return null
    }
  }
}
