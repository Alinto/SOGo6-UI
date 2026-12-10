import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PasswordForm from '../password-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.

const changeButton = () => screen.getByRole('button', { name: 'submit.string' })

describe('PasswordForm', () => {
  it('shows a titled card with the three labelled password fields', () => {
    render(<PasswordForm />)

    expect(
      screen.getByRole('heading', { name: 'title.string' })
    ).toBeInTheDocument()
    expect(screen.getByText('description.string')).toBeInTheDocument()
    expect(screen.getByLabelText('current.string')).toHaveAttribute(
      'autocomplete',
      'current-password'
    )
    expect(screen.getByLabelText('new.string')).toHaveAttribute(
      'autocomplete',
      'new-password'
    )
    expect(screen.getByLabelText('confirm.string')).toHaveAttribute(
      'type',
      'password'
    )
  })

  it('has its own change button, enabled once a field is filled', async () => {
    render(<PasswordForm />)
    expect(changeButton()).toBeDisabled()

    await userEvent.type(screen.getByLabelText('current.string'), 'secret')

    expect(changeButton()).toBeEnabled()
  })

  it('stays out of the page save bar', () => {
    render(<PasswordForm />)
    expect(
      screen.queryByRole('button', { name: 'actions.save.string' })
    ).not.toBeInTheDocument()
  })
})
