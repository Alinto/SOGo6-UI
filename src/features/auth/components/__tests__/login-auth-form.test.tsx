import type { ProfileData } from '@/features/user-profile/profile-types'
import { profileApi } from '@/features/user-profile/store/profile-api'
import { subscribeToAnnouncements } from '@/lib/a11y/announcer'
import { makeStore } from '@/lib/redux/store'
import StoreProvider from '@/lib/redux/store-provider'
import '@testing-library/jest-dom'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { Provider } from 'react-redux'
import { LoginAuthForm } from '../login-auth-form'

const mockLogin = jest.fn()
jest.mock('@/features/auth/components/store/auth.api', () => ({
  useLoginMutation: () => [mockLogin],
}))

const mockGetUserPreferences = jest.fn()
jest.mock('@/features/user-settings/store/user-preferences-api', () => ({
  ...jest.requireActual('@/features/user-settings/store/user-preferences-api'),
  useLazyGetUserPreferencesQuery: () => [mockGetUserPreferences],
}))
const preferencesWithFirstModule = (firstModule: string) => ({
  unwrap: () =>
    Promise.resolve({
      data: { USER_GENERAL: { SOGO_U_FIRST_MODULE: firstModule } },
    }),
})

const mockWaitForLogoutWipe = jest.fn(() => Promise.resolve())
jest.mock('@/features/offline/auth/logout-wipe', () => ({
  ...jest.requireActual('@/features/offline/auth/logout-wipe'),
  waitForLogoutWipe: () => mockWaitForLogoutWipe(),
}))

// Mock next-intl
const mockTranslate = jest.fn((key: string) => key)
jest.mock('next-intl', () => ({
  useTranslations: () => mockTranslate,
}))

// Mock navigation with searchParams
const mockPush = jest.fn()
const mockSearchParams = new URLSearchParams('email=test@example.com')

jest.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
}))

jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

const renderWithProvider = (ui: React.ReactElement) => {
  return render(<StoreProvider>{ui}</StoreProvider>)
}

describe('LoginAuthForm - Step 2 (Password)', () => {
  const originalOnLine = navigator.onLine

  beforeEach(() => {
    jest.clearAllMocks()
    mockGetUserPreferences.mockReturnValue(preferencesWithFirstModule('mail'))
    mockSearchParams.set('email', 'test@example.com')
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

  it('renders email from searchParams as read-only', () => {
    renderWithProvider(<LoginAuthForm />)
    const emailDisplay = screen.getByText('test@example.com')
    expect(emailDisplay).toBeInTheDocument()
  })

  it('renders password input field', () => {
    renderWithProvider(<LoginAuthForm />)
    const passwordInput = screen.getByLabelText(/password.label.string/i)
    expect(passwordInput).toBeInTheDocument()
  })

  it('renders remember me checkbox', () => {
    renderWithProvider(<LoginAuthForm />)
    const rememberMeCheckbox = screen.getByRole('checkbox')
    expect(rememberMeCheckbox).toBeInTheDocument()
  })

  it('renders remember me label', () => {
    renderWithProvider(<LoginAuthForm />)
    const rememberMeLabel = screen.getByText(/remember_me.string/i)
    expect(rememberMeLabel).toBeInTheDocument()
  })

  it('renders submit button', () => {
    renderWithProvider(<LoginAuthForm />)
    const submitButton = screen.getByRole('button', { name: /login.string/i })
    expect(submitButton).toBeInTheDocument()
    expect(submitButton).toHaveAttribute('type', 'submit')
  })

  it('reads out the missing password when the field has the focus', async () => {
    const heard = jest.fn()
    const unsubscribe = subscribeToAnnouncements(heard)
    renderWithProvider(<LoginAuthForm />)

    await userEvent.click(screen.getByLabelText(/password.label.string/i))
    await userEvent.keyboard('{Enter}')

    const error = await screen.findByText(/password.error/)
    await waitFor(() =>
      expect(heard).toHaveBeenCalledWith(error.textContent, 'polite')
    )
    unsubscribe()
  })

  it('renders without crashing', () => {
    const { container } = renderWithProvider(<LoginAuthForm />)
    expect(container).toBeTruthy()
  })

  it('redirects to login page if no email in searchParams', async () => {
    mockSearchParams.delete('email')

    renderWithProvider(<LoginAuthForm />)

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/auth/login')
    })
  })

  it('renders back button to return to email step', () => {
    renderWithProvider(<LoginAuthForm />)
    const backButton = screen.getByRole('button', {
      name: /change_email.string/i,
    })
    expect(backButton).toBeInTheDocument()
    expect(backButton).toHaveAttribute('type', 'button')
  })

  it('navigates to login page when back button is clicked', () => {
    renderWithProvider(<LoginAuthForm />)
    screen.getByRole('button', { name: /change_email.string/i }).click()
    expect(mockPush).toHaveBeenCalledWith('/auth/login')
  })

  it('renders email label', () => {
    renderWithProvider(<LoginAuthForm />)
    const emailLabel = screen.getByText(/email.label.string/i)
    expect(emailLabel).toBeInTheDocument()
  })

  it('password input has correct attributes', () => {
    renderWithProvider(<LoginAuthForm />)
    const passwordInput = screen.getByLabelText(/password.label.string/i)
    expect(passwordInput).toHaveAttribute('autoComplete', 'current-password')
    // autoFocus is handled by React, not visible as HTML attribute
    // expect(passwordInput).toHaveAttribute('autoFocus')
  })

  it('drops the previous account cache before storing the new session', async () => {
    const payload = {
      uid: 'cmallatrait@dev.alinto.org',
      cn: 'Centre Maltraitance',
      email: 'cmallatrait@dev.alinto.org',
    }
    const token = `e30.${Buffer.from(JSON.stringify(payload)).toString('base64')}.sig`
    mockLogin.mockReturnValue({
      unwrap: () => Promise.resolve({ data: { jwt_token: token } }),
    })

    const store = makeStore()
    store.dispatch(
      profileApi.util.upsertQueryData('getUserProfile', undefined, {
        mailboxes: [
          {
            id: '0',
            identities: [
              {
                mail: 'cmallatrait@snapshot.alinto.org',
                name: 'Centre Maltraitance',
                replyTo: '',
                isDefault: true,
                signatures: [],
              },
            ],
            receipts: {},
            certificates: {},
          },
        ],
        prefs: {},
        ui: {},
      } as ProfileData)
    )
    expect(store.getState().api.queries).not.toEqual({})

    render(
      <Provider store={store}>
        <LoginAuthForm />
      </Provider>
    )

    fireEvent.change(screen.getByLabelText(/password.label.string/i), {
      target: { value: 'secret' },
    })
    fireEvent.click(screen.getByRole('button', { name: /login.string/i }))

    await waitFor(() => {
      expect(store.getState().auth.user?.email).toBe(payload.email)
    })
    expect(store.getState().api.queries).toEqual({})
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/u/0/INBOX'))
  })

  it('waits for a running logout wipe before storing the new session', async () => {
    const payload = {
      uid: 'cmallatrait@dev.alinto.org',
      cn: 'Centre Maltraitance',
      email: 'cmallatrait@dev.alinto.org',
    }
    const token = `e30.${Buffer.from(JSON.stringify(payload)).toString('base64')}.sig`
    mockLogin.mockReturnValue({
      unwrap: () => Promise.resolve({ data: { jwt_token: token } }),
    })
    let finishWipe: () => void = () => undefined
    mockWaitForLogoutWipe.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishWipe = resolve
      })
    )
    // makeStore rehydrates the session a previous test left in storage.
    window.localStorage.clear()
    window.sessionStorage.clear()

    const store = makeStore()
    expect(store.getState().auth.user).toBeNull()
    render(
      <Provider store={store}>
        <LoginAuthForm />
      </Provider>
    )
    fireEvent.change(screen.getByLabelText(/password.label.string/i), {
      target: { value: 'secret' },
    })
    fireEvent.click(screen.getByRole('button', { name: /login.string/i }))

    await waitFor(() => expect(mockWaitForLogoutWipe).toHaveBeenCalled())
    expect(store.getState().auth.user).toBeNull()
    expect(mockPush).not.toHaveBeenCalled()

    finishWipe()
    await waitFor(() => {
      expect(store.getState().auth.user?.email).toBe(payload.email)
    })
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/u/0/INBOX'))
  })

  describe('redirect after login', () => {
    const submitValidLogin = () => {
      const payload = { uid: 'u', cn: 'U', email: 'u@example.com' }
      const token = `e30.${Buffer.from(JSON.stringify(payload)).toString('base64')}.sig`
      mockLogin.mockReturnValue({
        unwrap: () => Promise.resolve({ data: { jwt_token: token } }),
      })
      renderWithProvider(<LoginAuthForm />)
      fireEvent.change(screen.getByLabelText(/password.label.string/i), {
        target: { value: 'secret' },
      })
      fireEvent.click(screen.getByRole('button', { name: /login.string/i }))
    }

    it.each([
      ['mail', '/u/0/INBOX'],
      ['calendar', '/calendars'],
      ['contact', '/address_books'],
      ['last', '/u/0/INBOX'],
    ])(
      'opens the default view "%s" chosen in the settings',
      async (firstModule, path) => {
        mockGetUserPreferences.mockReturnValue(
          preferencesWithFirstModule(firstModule)
        )
        submitValidLogin()
        await waitFor(() => expect(mockPush).toHaveBeenCalledWith(path))
        expect(mockPush).toHaveBeenCalledTimes(1)
      }
    )

    it('falls back to the inbox when the preferences are unavailable', async () => {
      mockGetUserPreferences.mockReturnValue({
        unwrap: () => Promise.reject(new Error('preferences unavailable')),
      })
      submitValidLogin()
      await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/u/0/INBOX'))
    })
  })

  it('goes to the MFA verify step without creating a session', async () => {
    // makeStore() reloads a session left in storage by a previous test
    sessionStorage.clear()
    localStorage.clear()
    mockLogin.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          data: { mfa_required: true, provider: 'totp', mfa_token: 'mfa-tok' },
        }),
    })
    const store = makeStore()
    render(
      <Provider store={store}>
        <LoginAuthForm />
      </Provider>
    )

    fireEvent.change(screen.getByLabelText(/password.label.string/i), {
      target: { value: 'secret' },
    })
    fireEvent.click(screen.getByRole('button', { name: /login.string/i }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/auth/login/mfa')
    })
    const auth = store.getState().auth
    expect(auth.token).toBeNull()
    expect(auth.mfaPending).toEqual({
      token: 'mfa-tok',
      stage: 'verify',
      provider: 'totp',
      allowedMethods: [],
      email: 'test@example.com',
      rememberMe: false,
    })
  })

  it('goes to the forced MFA enrollment when required', async () => {
    // makeStore() reloads a session left in storage by a previous test
    sessionStorage.clear()
    localStorage.clear()
    mockLogin.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          data: {
            enrollment_required: true,
            allowed_methods: ['totp'],
            mfa_token: 'mfa-tok',
          },
        }),
    })
    const store = makeStore()
    render(
      <Provider store={store}>
        <LoginAuthForm />
      </Provider>
    )

    fireEvent.change(screen.getByLabelText(/password.label.string/i), {
      target: { value: 'secret' },
    })
    fireEvent.click(screen.getByRole('button', { name: /login.string/i }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/auth/login/mfa/enroll')
    })
    const auth = store.getState().auth
    expect(auth.token).toBeNull()
    expect(auth.mfaPending?.stage).toBe('enroll')
    expect(auth.mfaPending?.allowedMethods).toEqual(['totp'])
  })

  it('shows an offline banner and disables submit while offline', () => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: false,
    })
    renderWithProvider(<LoginAuthForm />)
    expect(screen.getByTestId('login-offline-banner')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /login.string/i })).toBeDisabled()
  })
})

describe('LoginAuthForm with a picked login domain', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSearchParams.set('email', 'john')
    mockSearchParams.set('domain', 'acme.com')
  })

  afterEach(() => {
    mockSearchParams.set('email', 'test@example.com')
    mockSearchParams.delete('domain')
  })

  it('shows the domain and sends it apart from the login', async () => {
    mockLogin.mockReturnValue({
      unwrap: () => Promise.reject({ status: 401 }),
    })
    renderWithProvider(<LoginAuthForm />)

    expect(screen.getByText('john (acme.com)')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/password.label.string/i), {
      target: { value: 'secret' },
    })
    fireEvent.click(screen.getByRole('button', { name: /login.string/i }))

    await waitFor(() =>
      expect(mockLogin).toHaveBeenCalledWith({
        username: 'john',
        password: 'secret',
        domain: 'acme.com',
      })
    )
  })
})

describe('LoginAuthForm with a blocked login', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('shows the too many failed logins message on 429', async () => {
    mockLogin.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 429,
          data: { error_code: 'S000219', error_msg: 'Login Blocked' },
        }),
    })
    renderWithProvider(<LoginAuthForm />)

    fireEvent.change(screen.getByLabelText(/password.label.string/i), {
      target: { value: 'secret' },
    })
    fireEvent.click(screen.getByRole('button', { name: /login.string/i }))

    expect(
      await screen.findByText('error.too_many_failed_logins.string')
    ).toBeInTheDocument()
  })

  it('gives the password field the focus back after a refused login', async () => {
    mockLogin.mockReturnValue({
      unwrap: () => Promise.reject({ status: 401 }),
    })
    renderWithProvider(<LoginAuthForm />)
    const password = screen.getByLabelText(/password.label.string/i)
    const submit = screen.getByRole('button', { name: /login.string/i })

    fireEvent.change(password, { target: { value: 'secret' } })
    // As browsers do when the focused element is disabled.
    password.blur()
    fireEvent.click(submit)

    await screen.findByText('error.invalid_credentials.string')
    await waitFor(() => expect(password).toHaveFocus())
  })

  it('never shows the raw browser error when the server is unreachable', async () => {
    mockLogin.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 'FETCH_ERROR',
          error: 'TypeError: Failed to fetch',
        }),
    })
    renderWithProvider(<LoginAuthForm />)

    fireEvent.change(screen.getByLabelText(/password.label.string/i), {
      target: { value: 'secret' },
    })
    fireEvent.click(screen.getByRole('button', { name: /login.string/i }))

    expect(
      await screen.findByText('error.system_timeout.string')
    ).toBeInTheDocument()
    expect(screen.queryByText(/Failed to fetch/)).not.toBeInTheDocument()
  })
})
