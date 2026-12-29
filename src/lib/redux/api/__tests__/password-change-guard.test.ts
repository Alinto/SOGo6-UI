import {
  isPasswordJustChanged,
  REPLAY_WINDOW_MS,
  resetPasswordChangeGuard,
  runPasswordChange,
  waitForPasswordChange,
} from '../password-change-guard'

beforeEach(() => {
  resetPasswordChangeGuard()
  jest.useFakeTimers()
})
afterEach(() => jest.useRealTimers())

describe('password change guard', () => {
  it('does not wait without a change', async () => {
    await expect(waitForPasswordChange()).resolves.toBeUndefined()
    expect(isPasswordJustChanged()).toBe(false)
  })

  it('makes the others wait until the answer', async () => {
    let finish: (result: unknown) => void = () => undefined
    const change = runPasswordChange(
      () => new Promise((resolve) => (finish = resolve))
    )
    const waited = jest.fn()
    const waiting = waitForPasswordChange().then(waited)
    await Promise.resolve()
    expect(waited).not.toHaveBeenCalled()

    finish({ data: {} })
    await change
    await waiting
    expect(waited).toHaveBeenCalled()
  })

  it('opens the replay window after a success only', async () => {
    await runPasswordChange(() => ({ error: { status: 400 } }))
    expect(isPasswordJustChanged()).toBe(false)

    await runPasswordChange(() => ({ data: {} }))
    expect(isPasswordJustChanged()).toBe(true)
    jest.advanceTimersByTime(REPLAY_WINDOW_MS)
    expect(isPasswordJustChanged()).toBe(false)
  })

  it('releases the others when the change throws', async () => {
    await expect(
      runPasswordChange(() => Promise.reject(new Error('boom')))
    ).rejects.toThrow('boom')
    await expect(waitForPasswordChange()).resolves.toBeUndefined()
  })
})
