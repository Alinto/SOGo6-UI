import { useProfile } from '@/features/user-profile'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { useChangePasswordMutation } from '../../store/password-api'
import PasswordForm from '../password-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.
jest.mock('@/features/user-profile', () => ({ useProfile: jest.fn() }))
jest.mock('../../store/password-api', () => ({
  useChangePasswordMutation: jest.fn(),
}))
jest.mock('sonner', () => ({ toast: { success: jest.fn() } }))

const changePassword = jest.fn()
const answer = (result: Promise<unknown>) =>
  changePassword.mockReturnValue({ unwrap: () => result })
const refuse = (error_code: string, data: unknown = null) =>
  answer(
    Promise.reject({ status: 400, data: { error_code, error_msg: 'm', data } })
  )

const renderForm = (uiSettings = {}) => {
  ;(useProfile as jest.Mock).mockReturnValue({
    user: { uid: 'bob@example.org' },
    uiSettings,
  })
  return render(<PasswordForm />)
}

const changeButton = () => screen.getByRole('button', { name: 'submit.string' })
const field = (name: 'current' | 'new' | 'confirm') =>
  screen.getByLabelText(`${name}.string`)
const submit = async (current: string, next: string, confirm = next) => {
  await userEvent.type(field('current'), current)
  await userEvent.type(field('new'), next)
  await userEvent.type(field('confirm'), confirm)
  await userEvent.click(changeButton())
}

beforeEach(() => {
  jest.clearAllMocks()
  ;(useChangePasswordMutation as jest.Mock).mockReturnValue([changePassword])
  answer(Promise.resolve({ error_code: 'S000000' }))
})

describe('PasswordForm', () => {
  it('shows a titled card with the three labelled password fields', () => {
    renderForm()

    expect(
      screen.getByRole('heading', { name: 'title.string' })
    ).toBeInTheDocument()
    expect(screen.getByText('description.string')).toBeInTheDocument()
    expect(field('current')).toHaveAttribute('autocomplete', 'current-password')
    expect(field('new')).toHaveAttribute('autocomplete', 'new-password')
    expect(field('confirm')).toHaveAttribute('type', 'password')
  })

  it('has its own change button, enabled once a field is filled', async () => {
    renderForm()
    expect(changeButton()).toBeDisabled()

    await userEvent.type(field('current'), 'secret')

    expect(changeButton()).toBeEnabled()
  })

  it('stays out of the page save bar', () => {
    renderForm()
    expect(
      screen.queryByRole('button', { name: 'actions.save.string' })
    ).not.toBeInTheDocument()
  })

  it('sends the passwords as typed, then empties the form', async () => {
    renderForm()
    await submit(' old ', 'é ')

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('success.string')
    )
    expect(changePassword).toHaveBeenCalledWith({
      password: ' old ',
      new_password: 'é ',
    })
    expect(field('current')).toHaveValue('')
    expect(field('new')).toHaveValue('')
    expect(changeButton()).toBeDisabled()
  })

  it.each([
    ['same', 'old', 'old', 'old', 'error.same.string'],
    ['confirmation', 'old', 'new', 'other', 'error.mismatch.string'],
  ])(
    'refuses before sending: %s',
    async (_, current, next, confirm, message) => {
      renderForm()
      await submit(current, next, confirm)

      expect(await screen.findByText(message)).toBeInTheDocument()
      expect(changePassword).not.toHaveBeenCalled()
    }
  )

  it('shows and checks the policy of a SQL user source', async () => {
    renderForm({
      US_DB_PWD_POLICY: true,
      US_DB_PWD_LEN_MIN: 5,
      US_DB_PWD_DIGITS_MIN: 1,
      US_DB_PWD_SPECIAL_MIN: 0,
    })
    const rules = 'rule.len_min.string rule.digits_min.string'
    expect(field('new')).toHaveAccessibleDescription(
      `${rules} rule.special_forbidden.string`
    )

    await submit('old', 'abc')

    expect(await screen.findByText(rules)).toBeInTheDocument()
    expect(changePassword).not.toHaveBeenCalled()
  })

  it('lets the server decide without policy', async () => {
    renderForm({ US_DB_PWD_POLICY: false, US_DB_PWD_LEN_MIN: 50 })
    await submit('old', 'x')
    await waitFor(() => expect(changePassword).toHaveBeenCalled())
  })

  it('shows a wrong current password on its field and keeps the values', async () => {
    refuse('S000932')
    renderForm()
    await submit('typo', 'new')

    expect(
      await screen.findByText('error.wrong_current.string')
    ).toBeInTheDocument()
    expect(field('current')).toBeInvalid()
    expect(field('current')).toHaveFocus()
    expect(field('new')).toHaveValue('new')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('shows the reason of the LDAP server on the new password', async () => {
    refuse('S000935', { ppolicy: 'passwordInHistory' })
    renderForm()
    await submit('old', 'new')

    expect(await screen.findByText('ldap.in_history.string')).toBeVisible()
    expect(field('new')).toBeInvalid()
  })

  it('shows other errors under the form, removed by the next try', async () => {
    refuse('S000938')
    renderForm()
    await submit('old', 'new')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'error.uncertain.string'
    )

    answer(Promise.resolve({}))
    await userEvent.click(changeButton())
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
