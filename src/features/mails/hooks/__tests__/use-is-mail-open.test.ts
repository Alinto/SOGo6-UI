import { renderHook } from '@testing-library/react'
import { usePathname } from 'next/navigation'
import { useIsMailOpen } from '../use-is-mail-open'

jest.mock('next/navigation', () => ({ usePathname: jest.fn() }))

describe('useIsMailOpen', () => {
  it.each([
    ['/fr/u/0/INBOX', false],
    ['/fr/u/0/INBOX/36', true],
    ['/u/0/Projets%2FClient/36', true],
    ['/fr/u/0/outbox', false],
    ['/fr/calendars', false],
  ])('%s: %s', (path, expected) => {
    ;(usePathname as jest.Mock).mockReturnValue(path)
    expect(renderHook(() => useIsMailOpen()).result.current).toBe(expected)
  })
})
