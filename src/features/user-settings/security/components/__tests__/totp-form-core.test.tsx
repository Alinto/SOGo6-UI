import type { UserPreferences } from '@/features/user-settings/store/user-preferences-api-types'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TotpSettingsForm from '../totp-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.

jest.mock('@/components/ui/qrcode', () => ({
  __esModule: true,
  default: ({ text }: { text: string }) => <canvas data-text={text} />,
}))

const preferences = (enabled: boolean) =>
  ({
    USER_SECURITY: {
      SOGO_U_MFA_ENABLE: enabled,
      SOGO_U_MFA_METHOD: enabled ? 'totp' : null,
    },
  }) as unknown as UserPreferences

const renderForm = (
  update = jest.fn().mockResolvedValue({}),
  enabled = false
) => render(<TotpSettingsForm data={preferences(enabled)} update={update} />)

const totpSwitch = () =>
  screen.getByRole('switch', { name: 'totp.title.string' })
const saveButton = () =>
  screen.queryByRole('button', { name: 'actions.save.string' })

describe('TotpSettingsForm', () => {
  it('starts with the TOTP switch in a titled card', () => {
    renderForm()
    expect(
      screen.getByRole('heading', { name: 'sections.two_factor.string' })
    ).toBeInTheDocument()
    expect(totpSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(saveButton()).not.toBeInTheDocument()
  })

  it('hides the QR code and the code field while TOTP is off', () => {
    renderForm()
    expect(
      screen.queryByRole('img', { name: 'totp.qr_code.string' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText('totp.verification_code.title.string')
    ).not.toBeInTheDocument()
  })

  it('shows the QR code and the code field once TOTP is on', async () => {
    renderForm()
    await userEvent.click(totpSwitch())

    expect(
      screen.getByRole('img', { name: 'totp.qr_code.string' })
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText('totp.verification_code.title.string')
    ).toHaveAccessibleDescription('totp.verification_code.description.string')
    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
  })

  it('shows the code field when TOTP is already enabled', () => {
    renderForm(undefined, true)
    expect(totpSwitch()).toHaveAttribute('aria-checked', 'true')
    expect(
      screen.getByLabelText('totp.verification_code.title.string')
    ).toBeInTheDocument()
  })

  it('saves the TOTP method, then hides the save bar', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)

    await userEvent.click(totpSwitch())
    await userEvent.click(saveButton()!)

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith({
        SOGO_U_MFA_ENABLE: true,
        SOGO_U_MFA_METHOD: 'totp',
      })
    )
    await waitFor(() => expect(saveButton()).not.toBeInTheDocument())
    expect(totpSwitch()).toHaveAttribute('aria-checked', 'true')
  })

  it('keeps the change and the save bar when the save fails', async () => {
    const update = jest.fn().mockRejectedValue(new Error('500'))
    renderForm(update)

    await userEvent.click(totpSwitch())
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(saveButton()).toBeEnabled()
    expect(totpSwitch()).toHaveAttribute('aria-checked', 'true')
  })

  it('discards the change', async () => {
    renderForm()
    await userEvent.click(totpSwitch())
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(totpSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(saveButton()).not.toBeInTheDocument()
  })
})
