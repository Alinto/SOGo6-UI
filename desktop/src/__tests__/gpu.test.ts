import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isGpuCrash, shouldDisableGpu, type GpuEnvironment } from '../gpu'

const linux = (
  env: Record<string, string | undefined>,
  argv: string[] = []
): GpuEnvironment => ({ platform: 'linux', env, argv })

describe('shouldDisableGpu', () => {
  it('turns the GPU off on Wayland in automatic mode', () => {
    assert.equal(
      shouldDisableGpu(null, linux({ XDG_SESSION_TYPE: 'wayland' })),
      true
    )
    assert.equal(
      shouldDisableGpu(null, linux({ WAYLAND_DISPLAY: 'wayland-0' })),
      true
    )
    assert.equal(
      shouldDisableGpu(null, linux({ XDG_SESSION_TYPE: 'x11' })),
      false
    )
  })

  it('keeps the GPU when the app is forced onto XWayland', () => {
    assert.equal(
      shouldDisableGpu(
        null,
        linux({ XDG_SESSION_TYPE: 'wayland' }, ['--ozone-platform=x11'])
      ),
      false
    )
  })

  it('keeps the GPU on other systems', () => {
    const env = { WAYLAND_DISPLAY: 'wayland-0' }
    assert.equal(
      shouldDisableGpu(null, { platform: 'win32', env, argv: [] }),
      false
    )
    assert.equal(
      shouldDisableGpu(null, { platform: 'darwin', env, argv: [] }),
      false
    )
  })

  it('follows an explicit setting', () => {
    const wayland = linux({ XDG_SESSION_TYPE: 'wayland' })
    assert.equal(shouldDisableGpu(true, wayland), false)
    assert.equal(shouldDisableGpu(false, linux({})), true)
  })
})

describe('isGpuCrash', () => {
  it('reacts to GPU process crashes in automatic mode only', () => {
    assert.equal(isGpuCrash({ type: 'GPU', reason: 'crashed' }, null), true)
    assert.equal(isGpuCrash({ type: 'GPU', reason: 'crashed' }, true), false)
    assert.equal(isGpuCrash({ type: 'GPU', reason: 'clean-exit' }, null), false)
    assert.equal(isGpuCrash({ type: 'GPU', reason: 'killed' }, null), false)
    assert.equal(
      isGpuCrash({ type: 'Utility', reason: 'crashed' }, null),
      false
    )
  })
})
