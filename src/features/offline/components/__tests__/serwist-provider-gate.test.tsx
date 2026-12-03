/**
 * @jest-environment jsdom
 */
import type { EnvVariables } from '@/lib/env-service'
import { render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import SerwistProviderGate from '../serwist-provider-gate'

let mockEnv: { envVars: EnvVariables | null; loading: boolean } = {
  envVars: null,
  loading: true,
}
const mockDisable = jest.fn()
const mockProviderProps = jest.fn()

jest.mock('@/lib/env-service', () => ({
  useEnvVars: () => mockEnv,
}))

jest.mock('@/features/offline/pwa-kill-switch', () => ({
  disableInstalledPwa: () => mockDisable(),
}))

jest.mock('next/dynamic', () => () => {
  function MockSerwistProvider(
    props: Record<string, unknown> & { children: ReactNode }
  ) {
    mockProviderProps(props)
    return <>{props.children}</>
  }
  return MockSerwistProvider
})

function renderGate() {
  return render(
    <SerwistProviderGate>
      <span data-testid="child" />
    </SerwistProviderGate>
  )
}

describe('SerwistProviderGate', () => {
  beforeEach(() => {
    mockDisable.mockReset()
    mockProviderProps.mockReset()
  })

  it('neither registers nor unregisters while /env is loading', async () => {
    mockEnv = { envVars: null, loading: true }
    renderGate()
    expect(screen.getByTestId('child')).toBeInTheDocument()
    await Promise.resolve()
    expect(mockDisable).not.toHaveBeenCalled()
    expect(mockProviderProps).not.toHaveBeenCalled()
  })

  it('does nothing when /env has no PWA field (old cache, mock fallback)', async () => {
    mockEnv = {
      envVars: { REACT_APP_API_BASE_URL: '/fakeApi' },
      loading: false,
    }
    renderGate()
    await Promise.resolve()
    expect(mockDisable).not.toHaveBeenCalled()
    expect(mockProviderProps).not.toHaveBeenCalled()
  })

  it('removes an installed worker when /env says the PWA is off', async () => {
    mockEnv = { envVars: { PWA_ENABLED: false }, loading: false }
    renderGate()
    expect(screen.getByTestId('child')).toBeInTheDocument()
    await waitFor(() => expect(mockDisable).toHaveBeenCalled())
    expect(mockProviderProps).not.toHaveBeenCalled()
  })

  it('registers without reload-on-online or cache-on-navigation', () => {
    mockEnv = { envVars: { PWA_ENABLED: true }, loading: false }
    renderGate()
    expect(mockDisable).not.toHaveBeenCalled()
    expect(mockProviderProps).toHaveBeenCalledWith(
      expect.objectContaining({
        swUrl: '/serwist/sw.js',
        reloadOnOnline: false,
        cacheOnNavigation: false,
      })
    )
  })

  it('registers once /env arrives without remounting the app', () => {
    mockEnv = { envVars: null, loading: true }
    const { rerender } = renderGate()
    const child = screen.getByTestId('child')
    mockEnv = { envVars: { PWA_ENABLED: true }, loading: false }
    rerender(
      <SerwistProviderGate>
        <span data-testid="child" />
      </SerwistProviderGate>
    )
    expect(mockProviderProps).toHaveBeenCalled()
    expect(screen.getByTestId('child')).toBe(child)
  })
})
