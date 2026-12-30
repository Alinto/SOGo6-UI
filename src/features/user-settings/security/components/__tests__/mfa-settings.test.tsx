import { MFA_ERROR } from '@/features/auth/mfa/mfa-errors'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { MfaStatus } from '../../store/mfa-api'
import MfaSettings from '../mfa-settings'

// Key, plus the method when the message has one: 'settings.replace.string:totp'
jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string, values?: Record<string, string>) =>
    values?.method ? `${key}:${values.method}` : key,
}))

// The QR code is not under test
jest.mock('@/features/auth/mfa/mfa-setup-step', () => ({
  __esModule: true,
  default: () => <div>setup-step</div>,
}))

const mockStatus: { current: MfaStatus } = { current: {} as MfaStatus }
const mockRefetch = jest.fn()
const mockBeginSetup = jest.fn()
const mockDisableMfa = jest.fn()

jest.mock('../../store/mfa-api', () => ({
  useGetMfaStatusQuery: () => ({
    data: { data: mockStatus.current },
    error: undefined,
    isLoading: false,
    refetch: mockRefetch,
  }),
  useBeginMfaSetupMutation: () => [mockBeginSetup, { isLoading: false }],
  useConfirmMfaSetupMutation: () => [jest.fn(), { isLoading: false }],
  useDisableMfaMutation: () => [mockDisableMfa, { isLoading: false }],
}))

const METHOD = {
  provider: 'totp',
  created_at: '2026-12-01T10:00:00Z',
  last_used_at: '2026-12-03T09:00:00Z',
}

function setStatus(status: Partial<MfaStatus>) {
  mockStatus.current = {
    enabled: true,
    enforced: false,
    allowed_methods: ['totp'],
    method: null,
    ...status,
  }
}

/** Promise-like result of an RTK Query mutation trigger */
function resolved(data: unknown) {
  return { unwrap: () => Promise.resolve({ data }) }
}

function rejected(errorCode: string) {
  return {
    unwrap: () =>
      Promise.reject({
        status: 400,
        data: { data: null, error_code: errorCode, error_msg: 'error' },
      }),
  }
}

const SETUP = { provider: 'totp', otpauth_uri: 'otpauth://totp/x', secret: 'S' }

beforeEach(() => {
  jest.clearAllMocks()
})

describe('MfaSettings', () => {
  describe('without method', () => {
    beforeEach(() => setStatus({}))

    it('offers to enable each allowed method, nothing else', () => {
      render(<MfaSettings />)

      expect(
        screen.getByRole('button', { name: 'settings.enable.string:totp' })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'settings.disable.string' })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'settings.replace.string:totp' })
      ).not.toBeInTheDocument()
    })

    it('asks the password, then shows the setup step', async () => {
      const user = userEvent.setup()
      mockBeginSetup.mockReturnValue(resolved(SETUP))
      render(<MfaSettings />)

      await user.click(
        screen.getByRole('button', { name: 'settings.enable.string:totp' })
      )
      await user.type(screen.getByLabelText('password.label.string'), 'pw')
      await user.click(
        screen.getByRole('button', { name: 'settings.continue.string' })
      )

      expect(mockBeginSetup).toHaveBeenCalledWith({
        provider: 'totp',
        password: 'pw',
      })
      expect(await screen.findByText('setup-step')).toBeInTheDocument()
    })

    it('a method set up meanwhile: back to the state, reloaded', async () => {
      const user = userEvent.setup()
      mockBeginSetup.mockReturnValue(rejected(MFA_ERROR.CODE_REQUIRED))
      render(<MfaSettings />)

      await user.click(
        screen.getByRole('button', { name: 'settings.enable.string:totp' })
      )
      await user.type(screen.getByLabelText('password.label.string'), 'pw')
      await user.click(
        screen.getByRole('button', { name: 'settings.continue.string' })
      )

      // An information, not an error asking a code the user can't use here
      expect(
        await screen.findByText('settings.already_set.string')
      ).toBeInTheDocument()
      expect(
        screen.queryByText('error.code_required.string')
      ).not.toBeInTheDocument()
      expect(mockRefetch).toHaveBeenCalled()
      expect(
        screen.queryByLabelText('password.label.string')
      ).not.toBeInTheDocument()
    })
  })

  describe('with a method, MFA not enforced', () => {
    beforeEach(() => setStatus({ method: METHOD }))

    it('offers to disable it, not to change it', () => {
      render(<MfaSettings />)

      expect(
        screen.getByText('settings.active.string:totp')
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'settings.disable.string' })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'settings.replace.string:totp' })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'settings.enable.string:totp' })
      ).not.toBeInTheDocument()
    })

    it('disables it with the current code', async () => {
      const user = userEvent.setup()
      mockDisableMfa.mockReturnValue(resolved({ ...mockStatus.current }))
      render(<MfaSettings />)

      await user.click(
        screen.getByRole('button', { name: 'settings.disable.string' })
      )
      await user.type(screen.getByLabelText('code.label.string'), '123456')
      await user.click(
        screen.getByRole('button', { name: 'settings.disable.string' })
      )

      expect(mockDisableMfa).toHaveBeenCalledWith({ code: '123456' })
    })
  })

  describe('with a method, MFA enforced', () => {
    beforeEach(() => setStatus({ method: METHOD, enforced: true }))

    it('offers to change it, not to disable it', () => {
      render(<MfaSettings />)

      expect(screen.getByText('settings.enforced.string')).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'settings.replace.string:totp' })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'settings.disable.string' })
      ).not.toBeInTheDocument()
    })

    it('asks the current code, then shows the setup step', async () => {
      const user = userEvent.setup()
      mockBeginSetup.mockReturnValue(resolved(SETUP))
      render(<MfaSettings />)

      await user.click(
        screen.getByRole('button', { name: 'settings.replace.string:totp' })
      )
      expect(
        screen.getByText('settings.current_code.string')
      ).toBeInTheDocument()
      await user.type(screen.getByLabelText('code.label.string'), '123 456')
      await user.click(
        screen.getByRole('button', { name: 'settings.continue.string' })
      )

      expect(mockBeginSetup).toHaveBeenCalledWith({
        provider: 'totp',
        code: '123456',
      })
      expect(await screen.findByText('setup-step')).toBeInTheDocument()
    })

    it('the method was removed meanwhile: asks the password, reloaded', async () => {
      const user = userEvent.setup()
      mockBeginSetup.mockReturnValue(rejected(MFA_ERROR.PASSWORD_REQUIRED))
      render(<MfaSettings />)

      await user.click(
        screen.getByRole('button', { name: 'settings.replace.string:totp' })
      )
      await user.type(screen.getByLabelText('code.label.string'), '123456')
      await user.click(
        screen.getByRole('button', { name: 'settings.continue.string' })
      )

      expect(
        await screen.findByLabelText('password.label.string')
      ).toBeInTheDocument()
      expect(
        screen.getByText('error.password_required.string')
      ).toBeInTheDocument()
      await waitFor(() => expect(mockRefetch).toHaveBeenCalled())
    })
  })
})
