import { renderHook } from '@testing-library/react'
import { useRestoreMailLayoutPreferences } from '../use-restore-mail-layout-preferences'

const mockDispatch = jest.fn()
jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
}))

describe('useRestoreMailLayoutPreferences', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
  })

  it('restores the saved layout and density once mounted', () => {
    localStorage.setItem('sogo_mail_layout', 'split')
    localStorage.setItem('sogo_mail_density', 'compact')
    renderHook(() => useRestoreMailLayoutPreferences())
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'mailLayout/restoreMailLayoutPreferences',
        payload: { mode: 'split', density: 'compact' },
      })
    )
  })

  it('ignores unknown stored values', () => {
    localStorage.setItem('sogo_mail_layout', 'weird')
    localStorage.setItem('sogo_mail_density', 'compact')
    renderHook(() => useRestoreMailLayoutPreferences())
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { mode: undefined, density: 'compact' },
      })
    )
  })

  it('dispatches nothing when nothing is saved', () => {
    renderHook(() => useRestoreMailLayoutPreferences())
    expect(mockDispatch).not.toHaveBeenCalled()
  })
})
