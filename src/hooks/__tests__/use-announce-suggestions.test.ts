import { subscribeToAnnouncements } from '@/lib/a11y/announcer'
import { renderHook } from '@testing-library/react'
import { useAnnounceSuggestions } from '../use-announce-suggestions'

const translate = (key: string, values: Record<string, unknown>) =>
  [key, ...Object.values(values)].join(' ')
jest.mock('next-intl', () => ({ useTranslations: () => translate }))

describe('useAnnounceSuggestions', () => {
  const listener = jest.fn()
  let unsubscribe: () => void
  beforeEach(() => {
    listener.mockClear()
    unsubscribe = subscribeToAnnouncements(listener)
  })
  afterEach(() => unsubscribe())

  it('reads the count once for each text, when the search is over', () => {
    const { rerender } = renderHook(useAnnounceSuggestions, {
      initialProps: { query: '', count: 0, isReady: true },
    })
    rerender({ query: 'ma', count: 0, isReady: false })
    expect(listener).not.toHaveBeenCalled()

    rerender({ query: 'ma', count: 3, isReady: true })
    rerender({ query: 'ma', count: 2, isReady: true })
    rerender({ query: 'mar', count: 0, isReady: true })
    expect(listener.mock.calls.map(([message]) => message)).toEqual([
      'suggestions.string 3',
      'suggestions.string 0',
    ])
  })

  it('reads what is added', () => {
    const { result } = renderHook(() =>
      useAnnounceSuggestions({ query: '', count: 0, isReady: true })
    )
    result.current('Marie')
    expect(listener).toHaveBeenCalledWith('added_named.string Marie', 'polite')
  })
})
