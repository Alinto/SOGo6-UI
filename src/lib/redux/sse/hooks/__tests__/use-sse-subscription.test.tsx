import { useSSESubscription } from '@/lib/redux/sse/hooks/use-sse-subscription'
import type { SSEMessage } from '@/lib/redux/sse/types'
import { act, render } from '@testing-library/react'

jest.mock('@/lib/redux/sse/sse-api', () => ({
  getSSEServiceInstance: jest.fn(),
}))

const { getSSEServiceInstance } = jest.requireMock(
  '@/lib/redux/sse/sse-api'
) as { getSSEServiceInstance: jest.Mock }

function createService() {
  const handlers = new Set<(message: SSEMessage) => void>()
  return {
    subscribe: jest.fn((_type: string, handler: (m: SSEMessage) => void) => {
      handlers.add(handler)
      return () => handlers.delete(handler)
    }),
    emit: (data: unknown) =>
      handlers.forEach((handler) =>
        handler({ type: 'mail:received', data, timestamp: 0 })
      ),
    handlers,
  }
}

function Host({
  handler,
  enabled,
}: {
  handler: (message: SSEMessage) => void
  enabled?: boolean
}) {
  useSSESubscription('mail:received', handler, enabled)
  return null
}

beforeEach(() => {
  jest.useFakeTimers()
  getSSEServiceInstance.mockReset()
})

afterEach(() => {
  jest.useRealTimers()
})

describe('useSSESubscription', () => {
  it('subscribes once the service exists, and to each new instance', () => {
    const handler = jest.fn()
    getSSEServiceInstance.mockReturnValue(null)
    const { unmount } = render(<Host handler={handler} />)

    const first = createService()
    getSSEServiceInstance.mockReturnValue(first)
    act(() => jest.advanceTimersByTime(5000))
    expect(first.subscribe).toHaveBeenCalledWith(
      'mail:received',
      expect.any(Function)
    )
    first.emit({ id: '1' })
    expect(handler).toHaveBeenCalledTimes(1)

    // A reconnect replaces the service: the old subscription is dropped.
    const second = createService()
    getSSEServiceInstance.mockReturnValue(second)
    act(() => jest.advanceTimersByTime(5000))
    expect(first.handlers.size).toBe(0)
    second.emit({ id: '2' })
    expect(handler).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: { id: '2' } })
    )

    unmount()
    expect(second.handlers.size).toBe(0)
  })

  it('calls the latest handler without subscribing again', () => {
    const service = createService()
    getSSEServiceInstance.mockReturnValue(service)
    const first = jest.fn()
    const second = jest.fn()
    const { rerender } = render(<Host handler={first} />)
    rerender(<Host handler={second} />)

    service.emit({})
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
    expect(service.subscribe).toHaveBeenCalledTimes(1)
  })

  it('does nothing when disabled', () => {
    const service = createService()
    getSSEServiceInstance.mockReturnValue(service)
    render(<Host handler={jest.fn()} enabled={false} />)
    act(() => jest.advanceTimersByTime(10000))
    expect(service.subscribe).not.toHaveBeenCalled()
  })
})
