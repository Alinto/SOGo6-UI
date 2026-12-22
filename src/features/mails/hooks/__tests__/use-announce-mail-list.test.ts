import { announce } from '@/lib/a11y/announcer'
import { renderHook } from '@testing-library/react'
import { useAnnounceMailList } from '../use-announce-mail-list'

jest.mock('@/lib/a11y/announcer', () => ({ announce: jest.fn() }))

const base = {
  selectedCount: 0,
  view: 'inbox',
  isReady: true,
  count: 40,
  page: 1,
  pages: 2,
}

describe('useAnnounceMailList', () => {
  beforeEach(() => jest.clearAllMocks())

  it('says nothing when a folder opens, then reads each new view once loaded', () => {
    const { rerender } = renderHook(useAnnounceMailList, {
      initialProps: base,
    })
    expect(announce).not.toHaveBeenCalled()

    const next = { ...base, view: 'inbox?page=2', page: 2 }
    rerender({ ...next, isReady: false })
    expect(announce).not.toHaveBeenCalled()
    rerender(next)
    rerender({ ...next, count: 41 })
    expect(announce).toHaveBeenCalledTimes(1)
    expect(announce).toHaveBeenCalledWith('list_updated.string')
  })

  it('reads the number of selected messages, not the end of the selection', () => {
    const { rerender } = renderHook(useAnnounceMailList, {
      initialProps: base,
    })
    rerender({ ...base, selectedCount: 2 })
    rerender({ ...base, selectedCount: 0 })
    expect(announce).toHaveBeenCalledTimes(1)
    expect(announce).toHaveBeenCalledWith('selected.string')
  })
})
