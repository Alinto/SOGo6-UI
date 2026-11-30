import { renderHook } from '@testing-library/react'
import {
  resetAppliedLanguagePreference,
  useApplyLanguagePreference,
} from '../use-apply-language-preference'

const mockSwitchLocale = jest.fn()
let mockProfile: Record<string, unknown>

jest.mock('@/lib/i18n/use-switch-locale', () => ({
  useSwitchLocale: () => mockSwitchLocale,
}))
jest.mock('../use-profile', () => ({ useProfile: () => mockProfile }))

const loaded = (uid = 'a@x.fr', language = 'fr') => ({
  user: { uid },
  profile: {},
  language,
})

describe('useApplyLanguagePreference', () => {
  beforeEach(() => {
    sessionStorage.clear()
    mockSwitchLocale.mockClear()
    mockProfile = loaded()
  })

  it('waits for the profile, then applies the saved language', () => {
    mockProfile = { user: { uid: 'a@x.fr' } }
    const { rerender } = renderHook(() => useApplyLanguagePreference())
    expect(mockSwitchLocale).not.toHaveBeenCalled()
    mockProfile = loaded()
    rerender()
    expect(mockSwitchLocale).toHaveBeenCalledWith('fr')
  })

  it('applies it only once per login, even after a remount', () => {
    renderHook(() => useApplyLanguagePreference()).unmount()
    renderHook(() => useApplyLanguagePreference())
    expect(mockSwitchLocale).toHaveBeenCalledTimes(1)
  })

  it('applies it again after a logout, or for another user', () => {
    renderHook(() => useApplyLanguagePreference()).unmount()
    resetAppliedLanguagePreference()
    renderHook(() => useApplyLanguagePreference()).unmount()
    mockProfile = loaded('b@x.fr', 'en')
    renderHook(() => useApplyLanguagePreference())
    expect(mockSwitchLocale).toHaveBeenCalledTimes(3)
    expect(mockSwitchLocale).toHaveBeenLastCalledWith('en')
  })

  it('understands migrated names, and leaves an unset language alone', () => {
    mockProfile = loaded('a@x.fr', 'French')
    renderHook(() => useApplyLanguagePreference()).unmount()
    expect(mockSwitchLocale).toHaveBeenLastCalledWith('fr')
    mockProfile = loaded('b@x.fr', 'English')
    renderHook(() => useApplyLanguagePreference())
    expect(mockSwitchLocale).toHaveBeenLastCalledWith(undefined)
  })

  it('does nothing offline', () => {
    const spy = jest.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    renderHook(() => useApplyLanguagePreference())
    expect(mockSwitchLocale).not.toHaveBeenCalled()
    spy.mockRestore()
  })
})
