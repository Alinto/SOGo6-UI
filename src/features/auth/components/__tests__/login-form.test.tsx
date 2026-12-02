import { redirectToExternalLogin } from '@/features/auth/utils'
import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { LoginForm } from '../login-form'

jest.mock('@/features/auth/utils', () => {
  const actual = jest.requireActual<typeof import('@/features/auth/utils')>(
    '@/features/auth/utils'
  )
  return {
    ...actual,
    redirectToExternalLogin: jest.fn(),
  }
})

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}))

jest.mock('@/lib/i18n/config', () => ({
  getLocales: () => ['en', 'fr', 'de', 'es'],
}))

const mockPush = jest.fn()
const mockPathname = '/en/auth/login'

let mockSearchParams = new URLSearchParams()

jest.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
}))

jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => mockPathname,
  Link: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

const mockGetAuthMode = jest.fn()

let mockSystemState = { isLoading: false, isError: false }

jest.mock('@/features/auth/components/store/auth.api', () => ({
  useGetSystemQuery: () => ({
    data: { data: { system: { SOGO_S_DIRECT_LOGIN: false } } },
    ...mockSystemState,
    refetch: jest.fn(),
  }),
  useLazyGetAuthModeQuery: () => [mockGetAuthMode],
}))

let mockEnvVars: Record<string, string> | null = null

jest.mock('@/lib/env-service', () => ({
  useEnvVars: () => ({ envVars: mockEnvVars }),
}))

beforeEach(() => {
  mockSearchParams = new URLSearchParams()
  mockSystemState = { isLoading: false, isError: false }
  mockEnvVars = null
})

describe('LoginForm - Step 1 (Email + Language)', () => {
  const originalOnLine = navigator.onLine

  beforeEach(() => {
    jest.clearAllMocks()
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    })
  })

  afterEach(() => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: originalOnLine,
    })
  })

  it('renders email input field', () => {
    render(<LoginForm />)
    const emailInput = screen.getByLabelText(/email.label.string/i)
    expect(emailInput).toBeInTheDocument()
    expect(emailInput).toHaveAttribute('type', 'email')
  })

  it('renders language selector', () => {
    render(<LoginForm />)
    const languageLabel = screen.getByText(/language.label.string/i)
    expect(languageLabel).toBeInTheDocument()
  })

  it('renders submit button with correct text', () => {
    render(<LoginForm />)
    const submitButton = screen.getByRole('button', { name: /next.string/i })
    expect(submitButton).toBeInTheDocument()
    expect(submitButton).toHaveAttribute('type', 'submit')
  })

  it('does not render password field', () => {
    render(<LoginForm />)
    const passwordInputs = screen.queryAllByLabelText(/password/i)
    expect(passwordInputs).toHaveLength(0)
  })

  it('does not render remember me checkbox', () => {
    render(<LoginForm />)
    const checkbox = screen.queryByRole('checkbox')
    expect(checkbox).not.toBeInTheDocument()
  })

  it('renders without crashing', () => {
    const { container } = render(<LoginForm />)
    expect(container).toBeTruthy()
  })

  it('renders email placeholder', () => {
    render(<LoginForm />)
    const emailInput = screen.getByPlaceholderText(/email.placeholder.string/i)
    expect(emailInput).toBeInTheDocument()
  })

  it('renders language selector with all locales', () => {
    render(<LoginForm />)
    const languageLabel = screen.getByText(/language.label.string/i)
    expect(languageLabel).toBeInTheDocument()
  })

  it('shows an offline banner and disables submit while offline', () => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: false,
    })
    render(<LoginForm />)
    expect(screen.getByTestId('login-offline-banner')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /next.string/i })).toBeDisabled()
  })
})

describe('LoginForm auth mode', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    })
  })

  async function submit(email = 'user@example.com') {
    const user = userEvent.setup()
    render(<LoginForm />)
    await user.type(screen.getByLabelText(/email.label.string/i), email)
    await user.click(screen.getByRole('button', { name: /next.string/i }))
  }

  it('assigns an absolute openid location', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          data: { kind: 'openid', location: 'https://idp.example/auth' },
        }),
    })

    await submit()

    expect(redirectToExternalLogin).toHaveBeenCalledWith(
      'https://idp.example/auth'
    )
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('gives a redirect carrying a nonce kept by this tab', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          data: { kind: 'openid', location: 'https://idp.example/auth' },
        }),
    })

    await submit()

    const { username, redirect } = mockGetAuthMode.mock.calls[0][0]
    expect(username).toBe('user@example.com')
    const url = new URL(redirect)
    expect(`${url.origin}${url.pathname}`).toBe(
      `${window.location.origin}/en/auth/login/sso`
    )
    expect(url.searchParams.get('sso_nonce')).toMatch(/^[0-9a-f]{64}$/)
    expect(Object.values(window.sessionStorage)).toContain(
      url.searchParams.get('sso_nonce')
    )
  })

  it('stays on the form when the openid location is missing or relative', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          data: { kind: 'openid', location: '/relative' },
        }),
    })

    await submit()

    expect(redirectToExternalLogin).not.toHaveBeenCalled()
    expect(
      screen.getByText('error.unknown_provider.string')
    ).toBeInTheDocument()
  })

  it('goes to the password step for a plain login', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          data: { kind: 'plain', location: '' },
        }),
    })

    await submit('ada@example.com')

    expect(mockPush).toHaveBeenCalledWith(
      '/auth/login/pwd?email=ada%40example.com'
    )
    expect(redirectToExternalLogin).not.toHaveBeenCalled()
  })

  it('shows an unknown provider when cas has no location', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          data: { kind: 'cas', location: '' },
        }),
    })

    await submit()

    expect(redirectToExternalLogin).not.toHaveBeenCalled()
    expect(
      screen.getByText('error.unknown_provider.string')
    ).toBeInTheDocument()
  })

  it('shows the translated redirect error', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 400,
          data: {
            error_code: 'S000215',
            error_msg: 'SSO Redirect Url Not Allowed',
          },
        }),
    })

    await submit()

    expect(
      screen.getByText('error.sso_redirect_not_allowed.string')
    ).toBeInTheDocument()
    expect(
      screen.queryByText('SSO Redirect Url Not Allowed')
    ).not.toBeInTheDocument()
  })
})

describe('LoginForm email URL parameter', () => {
  function openWithEmailParam(email: string, otherParams = '') {
    window.history.replaceState(
      null,
      '',
      `/en/auth/login?email=${encodeURIComponent(email)}${otherParams}`
    )
    mockSearchParams = new URLSearchParams(window.location.search)
  }

  beforeEach(() => {
    jest.clearAllMocks()
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    })
  })

  afterEach(() => {
    window.history.replaceState(null, '', '/')
  })

  function mockPlainAuthMode() {
    mockGetAuthMode.mockReturnValue({
      unwrap: () => Promise.resolve({ data: { kind: 'plain', location: '' } }),
    })
  }

  it('waits for the system settings before submitting', async () => {
    mockPlainAuthMode()
    mockSystemState = { isLoading: true, isError: false }
    openWithEmailParam('ada@example.com')

    const { rerender } = render(<LoginForm />)

    expect(mockGetAuthMode).not.toHaveBeenCalled()
    expect(window.location.search).toBe('?email=ada%40example.com')

    mockSystemState = { isLoading: false, isError: false }
    rerender(<LoginForm />)

    await waitFor(() => expect(mockPush).toHaveBeenCalled())
    expect(mockGetAuthMode).toHaveBeenCalledTimes(1)
  })

  it('does not submit while the system settings failed to load', () => {
    mockPlainAuthMode()
    mockSystemState = { isLoading: false, isError: true }
    openWithEmailParam('ada@example.com')

    render(<LoginForm />)

    expect(mockGetAuthMode).not.toHaveBeenCalled()
    expect(window.location.search).toBe('?email=ada%40example.com')
  })

  it('keeps the email in the URL and does not submit while offline', () => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: false,
    })
    mockPlainAuthMode()
    openWithEmailParam('ada@example.com')

    render(<LoginForm />)

    expect(mockGetAuthMode).not.toHaveBeenCalled()
    expect(window.location.search).toBe('?email=ada%40example.com')
  })

  it('keeps the URL email over the configured prefill email', async () => {
    mockEnvVars = { LOGIN_PREFILL_EMAIL: 'prefill@example.com' }
    mockGetAuthMode.mockReturnValue({
      unwrap: () => Promise.reject({ status: 500, data: {} }),
    })
    openWithEmailParam('ada@example.com')

    const { rerender } = render(<LoginForm />)
    await waitFor(() => expect(mockGetAuthMode).toHaveBeenCalled())
    mockSearchParams = new URLSearchParams()
    rerender(<LoginForm />)

    expect(screen.getByLabelText(/email.label.string/i)).toHaveValue(
      'ada@example.com'
    )
  })

  it('uses the configured prefill email without an email parameter', async () => {
    mockEnvVars = { LOGIN_PREFILL_EMAIL: 'prefill@example.com' }

    render(<LoginForm />)

    await waitFor(() =>
      expect(screen.getByLabelText(/email.label.string/i)).toHaveValue(
        'prefill@example.com'
      )
    )
    expect(mockGetAuthMode).not.toHaveBeenCalled()
  })

  it('goes straight to the password step for a plain login', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () => Promise.resolve({ data: { kind: 'plain', location: '' } }),
    })
    openWithEmailParam('ada@example.com')

    render(<LoginForm />)

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith(
        '/auth/login/pwd?email=ada%40example.com'
      )
    )
    expect(mockGetAuthMode).toHaveBeenCalledWith(
      expect.objectContaining({ username: 'ada@example.com' })
    )
  })

  it('goes straight to the identity provider for an openid login', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          data: { kind: 'openid', location: 'https://idp.example/auth' },
        }),
    })
    openWithEmailParam('ada@example.com')

    render(<LoginForm />)

    await waitFor(() =>
      expect(redirectToExternalLogin).toHaveBeenCalledWith(
        'https://idp.example/auth'
      )
    )
  })

  it('submits only once in strict mode', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () => Promise.resolve({ data: { kind: 'plain', location: '' } }),
    })
    openWithEmailParam('ada@example.com')

    render(
      <React.StrictMode>
        <LoginForm />
      </React.StrictMode>
    )

    await waitFor(() => expect(mockPush).toHaveBeenCalled())
    expect(mockGetAuthMode).toHaveBeenCalledTimes(1)
  })

  it('removes the email from the URL and keeps the other parameters', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () => Promise.resolve({ data: { kind: 'plain', location: '' } }),
    })
    openWithEmailParam('ada@example.com', '&reason=session')

    render(<LoginForm />)

    await waitFor(() => expect(mockPush).toHaveBeenCalled())
    expect(window.location.search).toBe('?reason=session')
  })

  it('does not submit an invalid email and shows the validation error', async () => {
    openWithEmailParam('not-an-email')

    render(<LoginForm />)

    expect(
      await screen.findByText('email.error.invalid.string')
    ).toBeInTheDocument()
    expect(mockGetAuthMode).not.toHaveBeenCalled()
    expect(screen.getByLabelText(/email.label.string/i)).toHaveValue(
      'not-an-email'
    )
  })

  it('stays on the form with the email prefilled when the auth mode fails', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 400,
          data: {
            error_code: 'S000215',
            error_msg: 'SSO Redirect Url Not Allowed',
          },
        }),
    })
    openWithEmailParam('ada@example.com')

    render(<LoginForm />)

    expect(
      await screen.findByText('error.sso_redirect_not_allowed.string')
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/email.label.string/i)).toHaveValue(
      'ada@example.com'
    )
    expect(mockPush).not.toHaveBeenCalled()
  })
})
