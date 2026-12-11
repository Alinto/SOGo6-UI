import { render, screen } from '@testing-library/react'
import React from 'react'

jest.mock('@/features/user-profile', () => ({
  useProfile: jest.fn(),
}))
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))
jest.mock('@/features/user-settings/components/settings-block', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}))
jest.mock('../components/password-form', () => ({
  __esModule: true,
  default: () => <div data-testid="password-form" />,
}))
jest.mock('../components/mfa-settings', () => ({
  __esModule: true,
  default: () => <div data-testid="mfa-settings" />,
}))

import { useProfile } from '@/features/user-profile'
import SecuritySettings from '..'

const renderWith = (passwordChangeEnabled: boolean, mfaAvailable: boolean) => {
  ;(useProfile as jest.Mock).mockReturnValue({
    passwordChangeEnabled,
    mfaAvailable,
  })
  render(<SecuritySettings />)
}

describe('SecuritySettings', () => {
  it('shows both forms when both flags are on', () => {
    renderWith(true, true)
    expect(screen.getByTestId('password-form')).toBeInTheDocument()
    expect(screen.getByTestId('mfa-settings')).toBeInTheDocument()
  })

  it('keeps MFA when password change is disabled', () => {
    renderWith(false, true)
    expect(screen.queryByTestId('password-form')).not.toBeInTheDocument()
    expect(screen.getByTestId('mfa-settings')).toBeInTheDocument()
  })

  it('keeps the password form when MFA is disabled', () => {
    renderWith(true, false)
    expect(screen.getByTestId('password-form')).toBeInTheDocument()
    expect(screen.queryByTestId('mfa-settings')).not.toBeInTheDocument()
  })
})
