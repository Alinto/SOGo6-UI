import { renderHook } from '@testing-library/react'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    key === 'labels.$label2' ? 'Work' : `missing:${key}`,
}))

import { useMailTagDisplayName } from '../use-mail-tag-display-name'

describe('useMailTagDisplayName', () => {
  it('translates built-in labels', () => {
    const { result } = renderHook(() => useMailTagDisplayName())
    expect(result.current({ name: '$label2', is_default: true })).toBe('Work')
  })

  it('never looks up a translation for other default names', () => {
    const { result } = renderHook(() => useMailTagDisplayName())
    expect(
      result.current({ name: 'Alumni', is_default: true, label: '' })
    ).toBe('Alumni')
  })

  it('shows custom labels as they are', () => {
    const { result } = renderHook(() => useMailTagDisplayName())
    expect(
      result.current({ name: 'client', is_default: false, label: 'Client' })
    ).toBe('Client')
  })
})
