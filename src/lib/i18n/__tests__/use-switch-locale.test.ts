import { renderHook } from '@testing-library/react'
import { useSwitchLocale } from '../use-switch-locale'

const mockReplace = jest.fn()

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
}))

jest.mock('@/lib/i18n/navigation', () => ({
  usePathname: () => '/user_settings/general',
  useRouter: () => ({ replace: mockReplace }),
}))

jest.mock('@/lib/i18n/config', () => ({
  routing: { locales: ['en', 'fr'], defaultLocale: 'en' },
}))

describe('useSwitchLocale', () => {
  beforeEach(() => mockReplace.mockClear())

  it('moves the current page to the new language', () => {
    const { result } = renderHook(() => useSwitchLocale())
    result.current('fr')
    expect(mockReplace).toHaveBeenCalledWith('/user_settings/general', {
      locale: 'fr',
    })
  })

  it('stays put for the current language', () => {
    const { result } = renderHook(() => useSwitchLocale())
    result.current('en')
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('ignores a language the app does not serve', () => {
    const { result } = renderHook(() => useSwitchLocale())
    result.current('de')
    result.current(undefined)
    expect(mockReplace).not.toHaveBeenCalled()
  })
})
