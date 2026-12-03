import { WARM_APP_SHELL_MESSAGE } from '@/app/sw-runtime'
import { requestAppShellWarmup } from '../app-shell-warmup'

describe('requestAppShellWarmup', () => {
  it('posts the warm-up message to the controlling worker', () => {
    const postMessage = jest.fn()
    const container = {
      controller: { postMessage } as unknown as ServiceWorker,
    }
    expect(requestAppShellWarmup(container)).toBe(true)
    expect(postMessage).toHaveBeenCalledWith({ type: WARM_APP_SHELL_MESSAGE })
  })

  it('does nothing without a controlling worker', () => {
    expect(requestAppShellWarmup({ controller: null })).toBe(false)
    expect(requestAppShellWarmup(undefined)).toBe(false)
  })
})
