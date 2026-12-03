import { useNewMailNotificationsEnabled } from '@/features/mails/hooks/use-new-mail-notifications-enabled'
import { useGetUserPreferencesQuery } from '@/features/user-settings/store/user-preferences-api'
import { renderHook } from '@testing-library/react'

jest.mock('@/features/user-settings/store/user-preferences-api', () => ({
  useGetUserPreferencesQuery: jest.fn(),
}))

const mockedQuery = useGetUserPreferencesQuery as jest.Mock

function withPreferences(data: unknown) {
  mockedQuery.mockImplementation(
    (
      _arg: unknown,
      options: { selectFromResult: (result: { data?: unknown }) => unknown }
    ) => options.selectFromResult({ data })
  )
}

describe('useNewMailNotificationsEnabled', () => {
  it('follows SOGO_U_BROWSER_NOTIF', () => {
    withPreferences({ data: { USER_GENERAL: { SOGO_U_BROWSER_NOTIF: true } } })
    expect(
      renderHook(() => useNewMailNotificationsEnabled()).result.current
    ).toBe(true)
    withPreferences({ data: { USER_GENERAL: { SOGO_U_BROWSER_NOTIF: false } } })
    expect(
      renderHook(() => useNewMailNotificationsEnabled()).result.current
    ).toBe(false)
  })

  it('is off until the preferences are loaded, and can be skipped', () => {
    withPreferences(undefined)
    expect(
      renderHook(() => useNewMailNotificationsEnabled(true)).result.current
    ).toBe(false)
    expect(mockedQuery).toHaveBeenLastCalledWith(
      undefined,
      expect.objectContaining({ skip: true })
    )
  })
})
