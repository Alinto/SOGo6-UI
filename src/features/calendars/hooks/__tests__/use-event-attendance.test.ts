import type { CalendarEvent } from '@/features/calendars/calendars-types'
import { act, renderHook } from '@testing-library/react'

const mockPostAttendance = jest.fn()

jest.mock('@/features/calendars/store/calendars-api', () => ({
  usePostEventAttendanceMutation: () => [
    mockPostAttendance,
    { isLoading: false },
  ],
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector({ auth: { user: { email: 'me@example.com' } } }),
}))

import { useEventAttendance } from '../use-event-attendance'

const event = (overrides: Partial<CalendarEvent> = {}) =>
  ({
    key: 'evt-1',
    title: 'Review',
    attendees: [{ email: 'me@example.com', status: 'needs-action' }],
    ...overrides,
  }) as unknown as CalendarEvent

describe('useEventAttendance', () => {
  beforeEach(() => {
    mockPostAttendance.mockReset()
    mockPostAttendance.mockReturnValue({ unwrap: () => Promise.resolve() })
  })

  it.each(['accepted', 'declined', 'tentative'] as const)(
    'answers %s with the revision the user was shown',
    async (status) => {
      const { result } = renderHook(() =>
        useEventAttendance(event({ sequence: 2 }))
      )

      await act(() => result.current.handleAttendance(status))

      expect(mockPostAttendance).toHaveBeenCalledWith({
        eventKey: 'evt-1',
        status,
        sequence: 2,
        recurrence_id: undefined,
      })
    }
  )

  it('sends sequence 0 for an event that was never revised', async () => {
    const { result } = renderHook(() => useEventAttendance(event()))

    await act(() => result.current.handleAttendance('accepted'))

    expect(mockPostAttendance).toHaveBeenCalledWith(
      expect.objectContaining({ sequence: 0 })
    )
  })
})

describe('useEventAttendance booking refusals', () => {
  const refusal = {
    status: 409,
    data: {
      error_code: 'S000634',
      conflicts: [
        {
          resource_email: 'room@example.com',
          resource_name: 'Room',
          date_start: '2026-04-22T09:00:00+00:00',
          date_end: '2026-04-22T10:00:00+00:00',
          forceable: true,
        },
      ],
    },
  }

  beforeEach(() => {
    mockPostAttendance.mockReset()
  })

  it('keeps the conflicts and answers again with force', async () => {
    mockPostAttendance
      .mockReturnValueOnce({ unwrap: () => Promise.reject(refusal) })
      .mockReturnValueOnce({ unwrap: () => Promise.resolve() })
    const { result } = renderHook(() =>
      useEventAttendance(event({ sequence: 1 }))
    )

    await act(() => result.current.handleAttendance('accepted'))
    expect(result.current.bookingRefusal?.forceable).toBe(true)

    await act(() => result.current.forceAttendance())

    expect(mockPostAttendance).toHaveBeenLastCalledWith({
      eventKey: 'evt-1',
      status: 'accepted',
      sequence: 1,
      recurrence_id: undefined,
      force: true,
    })
    expect(result.current.bookingRefusal).toBeNull()
  })

  it('forgets the conflicts when dismissed', async () => {
    mockPostAttendance.mockReturnValueOnce({
      unwrap: () => Promise.reject(refusal),
    })
    const { result } = renderHook(() => useEventAttendance(event()))

    await act(() => result.current.handleAttendance('tentative'))
    act(() => result.current.dismissBookingRefusal())

    expect(result.current.bookingRefusal).toBeNull()
  })

  it('still rejects on other errors', async () => {
    mockPostAttendance.mockReturnValueOnce({
      unwrap: () => Promise.reject({ status: 500, data: {} }),
    })
    const { result } = renderHook(() => useEventAttendance(event()))

    await expect(
      act(() => result.current.handleAttendance('accepted'))
    ).rejects.toEqual({ status: 500, data: {} })
    expect(result.current.bookingRefusal).toBeNull()
  })
})
