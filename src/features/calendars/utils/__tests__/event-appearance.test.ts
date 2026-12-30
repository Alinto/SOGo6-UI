import {
  getEventDisplayState,
  isEventStruck,
} from '@/features/calendars/utils/event-appearance'

const me = 'me@example.com'
const invitation = (status: string) =>
  ({
    status: 'confirmed',
    organizer: { email: 'boss@example.com' },
    attendees: [{ email: 'ME@example.com', status }],
  }) as Parameters<typeof getEventDisplayState>[0]

describe('getEventDisplayState', () => {
  it("reads the user's own answer to an invitation", () => {
    expect(getEventDisplayState(invitation('needs-action'), me)).toBe(
      'unanswered'
    )
    expect(getEventDisplayState(invitation('declined'), me)).toBe('declined')
    expect(getEventDisplayState(invitation('accepted'), me)).toBe('confirmed')
  })

  it('shows a cancelled event as cancelled whatever the answer', () => {
    const event = {
      ...invitation('needs-action'),
      status: 'cancelled' as const,
    }
    expect(getEventDisplayState(event, me)).toBe('cancelled')
    expect(isEventStruck('cancelled')).toBe(true)
    expect(isEventStruck('tentative')).toBe(false)
  })
})
