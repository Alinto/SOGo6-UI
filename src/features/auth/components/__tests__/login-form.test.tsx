import { redirectToExternalLogin } from '@/features/auth/utils'
import { subscribeToAnnouncements } from '@/lib/a11y/announcer'
import '@testing-library/jest-dom'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LoginForm, pickedLoginDomain } from '../login-form'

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
  getLocales: () => ['en', 'fr'],
  routing: { locales: ['en', 'fr'] },
}))

const mockPush = jest.fn()
const mockReplace = jest.fn()
const mockPathname = '/auth/login'

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}))

jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  usePathname: () => mockPathname,
  Link: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

const mockGetAuthMode = jest.fn()
let mockLoginDomains: string[] = []

jest.mock('@/features/auth/components/store/auth.api', () => ({
  useGetSystemQuery: () => ({
    data: {
      data: {
        system: {
          SOGO_S_DIRECT_LOGIN: false,
          SOGO_S_LOGIN_DOMAINS: mockLoginDomains,
        },
      },
    },
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
  useLazyGetAuthModeQuery: () => [mockGetAuthMode],
}))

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
    expect(emailInput).toHaveAttribute('autoComplete', 'username')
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

  it('reloads the login page in the selected language', async () => {
    // Radix Select needs these, jsdom has none of them.
    Element.prototype.hasPointerCapture = () => false
    Element.prototype.scrollIntoView = () => {}
    const user = userEvent.setup()
    render(<LoginForm />)
    await user.click(screen.getByRole('combobox'))
    await user.click(screen.getByRole('option', { name: 'Français' }))
    expect(mockReplace).toHaveBeenCalledWith('/auth/login', { locale: 'fr' })
  })

  it('shows the email error on a light background', async () => {
    render(<LoginForm />)
    fireEvent.click(screen.getByRole('button', { name: /next.string/i }))
    const error = await screen.findByText('email.error.required.string')
    expect(error).toHaveClass('bg-white', 'text-red-900')
  })

  it('reads out the error when the field already had the focus', async () => {
    const heard = jest.fn()
    const unsubscribe = subscribeToAnnouncements(heard)
    render(<LoginForm />)

    // The focus moves to the field, which is read with its error.
    await userEvent.click(screen.getByRole('button', { name: /next.string/i }))
    await screen.findByText('email.error.required.string')
    await waitFor(() =>
      expect(screen.getByLabelText('email.label.string')).toHaveFocus()
    )
    expect(heard).not.toHaveBeenCalled()

    // Each refused Enter is read, the same error included.
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(heard).toHaveBeenCalledTimes(2))
    expect(heard).toHaveBeenLastCalledWith(
      'email.error.required.string',
      'polite'
    )
    unsubscribe()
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

  it('asks the API to come back to the SSO page with a nonce', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          data: { kind: 'openid', location: 'https://idp.example/auth' },
        }),
    })

    await submit()

    const { redirect } = mockGetAuthMode.mock.calls[0][0]
    const url = new URL(redirect)
    expect(url.pathname).toMatch(/\/auth\/login\/sso$/)
    expect(url.searchParams.get('nonce')).toBe(
      sessionStorage.getItem('sogo.sso_nonce')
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

  it('never shows the raw browser error when the server is unreachable', async () => {
    mockGetAuthMode.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 'FETCH_ERROR',
          error: 'TypeError: Failed to fetch',
        }),
    })

    await submit()

    expect(screen.getByText('error.system_timeout.string')).toBeInTheDocument()
    expect(screen.queryByText(/Failed to fetch/)).not.toBeInTheDocument()
  })
})

describe('pickedLoginDomain', () => {
  it('returns the picked domain for a login without domain', () => {
    expect(pickedLoginDomain('john', 'acme.com', ['acme.com'])).toBe('acme.com')
  })

  it('ignores the picked domain for a full login', () => {
    expect(
      pickedLoginDomain('john@other.com', 'acme.com', ['acme.com'])
    ).toBeUndefined()
  })

  it('ignores the domain when there is no login domain list', () => {
    expect(pickedLoginDomain('john', 'acme.com', [])).toBeUndefined()
  })
})

describe('LoginForm with login domains (SOGO_S_LOGIN_DOMAINS)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockLoginDomains = ['acme.com', 'example.org']
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    })
    mockGetAuthMode.mockReturnValue({
      unwrap: () => Promise.resolve({ data: { kind: 'plain', location: '' } }),
    })
  })

  afterEach(() => {
    mockLoginDomains = []
  })

  it('asks for a username and shows the domain list', () => {
    render(<LoginForm />)
    const input = screen.getByLabelText(/username.label.string/i)
    expect(input).toHaveAttribute('type', 'text')
    expect(screen.getByText('domain.label.string')).toBeInTheDocument()
    // Radix renders the value twice (trigger + hidden native select)
    expect(screen.getAllByText('acme.com').length).toBeGreaterThan(0)
  })

  it('sends the first domain with a login without domain', async () => {
    const user = userEvent.setup()
    render(<LoginForm />)
    await user.type(screen.getByLabelText(/username.label.string/i), 'john')
    await user.click(screen.getByRole('button', { name: /next.string/i }))

    expect(mockGetAuthMode.mock.calls[0][0]).toMatchObject({
      username: 'john',
      domain: 'acme.com',
    })
    expect(mockPush).toHaveBeenCalledWith(
      '/auth/login/pwd?email=john&domain=acme.com'
    )
  })

  it('sends no domain with a full login', async () => {
    const user = userEvent.setup()
    render(<LoginForm />)
    await user.type(
      screen.getByLabelText(/username.label.string/i),
      'john@other.com'
    )
    await user.click(screen.getByRole('button', { name: /next.string/i }))

    expect(mockGetAuthMode.mock.calls[0][0].domain).toBeUndefined()
    expect(mockPush).toHaveBeenCalledWith(
      '/auth/login/pwd?email=john%40other.com'
    )
  })
})
