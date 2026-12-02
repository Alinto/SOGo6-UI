import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { MODE_CREATE, MODE_EDIT } from '../../external-accounts-utils'
import type { MailboxSettings } from '../../store/mailboxes-form-types'
import ExternalAccountForm from '../external-accounts-edit-form'

// next-intl comes from the root __mocks__: t(key) returns the key.

// The cards have their own tests: keep the form shell only.
jest.mock('../external-accounts-settings-tab', () => ({
  __esModule: true,
  default: () => <div data-testid="settings-cards" />,
}))
jest.mock('../external-accounts-security-tab', () => ({
  __esModule: true,
  default: () => <div data-testid="security-card" />,
}))

// The API <-> form mapping has its own tests: use form values directly.
jest.mock('../../store/mailboxes-utils', () => ({
  mapMailboxSettingsToApi: jest.fn((values) => values),
  mapMailboxSettingsToApiCreate: jest.fn((values) => values),
}))

const serverValues = (server: string) => ({
  server,
  port: 993,
  encryption: 'StartTLS' as const,
  auth_mech: 'plain' as const,
  username: 'user',
  password: 'password123',
})

const account: MailboxSettings = {
  id: '1',
  name: 'Work',
  mail_server: serverValues('imap.example.com'),
  mail_outgoing: serverValues('smtp.example.com'),
  identities: [
    {
      name: 'Me',
      mail: 'me@example.com',
      replyTo: 'me@example.com',
      isDefault: true,
      signatures: [],
    },
  ],
  receipts: {
    enabled: false,
    not_to_cc: 'never',
    outside_domain: 'never',
    other: 'never',
  },
}

const renderEdit = (
  manageData = jest.fn().mockResolvedValue({}),
  props: Partial<ComponentProps<typeof ExternalAccountForm>> = {}
) => {
  const handlers = { onBack: jest.fn(), onSuccess: jest.fn(), manageData }
  render(
    <ExternalAccountForm
      mode={MODE_EDIT}
      data={account}
      {...handlers}
      {...props}
    />
  )
  return handlers
}

describe('ExternalAccountForm', () => {
  it('shows a sub-view header with a back button and focuses its title', () => {
    renderEdit()

    const title = screen.getByRole('heading', { name: 'edit.title.string' })
    expect(title).toHaveFocus()
    expect(screen.getByText('Work')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'edit.back_button.string' })
    ).toBeInTheDocument()
    expect(screen.getByTestId('settings-cards')).toBeInTheDocument()
    expect(screen.getByTestId('security-card')).toBeInTheDocument()
  })

  it('titles the create form "new account"', () => {
    render(
      <ExternalAccountForm
        mode={MODE_CREATE}
        onBack={jest.fn()}
        manageData={jest.fn()}
      />
    )

    expect(
      screen.getByRole('heading', { name: 'new.title.string' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'new.create_button.string' })
    ).toHaveAttribute('type', 'submit')
  })

  it('goes back from the back arrow and from Cancel without saving', async () => {
    const user = userEvent.setup()
    const { onBack, manageData } = renderEdit()

    await user.click(
      screen.getByRole('button', { name: 'edit.back_button.string' })
    )
    await user.click(
      screen.getByRole('button', { name: 'new.back_button.string' })
    )

    expect(onBack).toHaveBeenCalledTimes(2)
    expect(manageData).not.toHaveBeenCalled()
  })

  it('saves, then calls onSuccess', async () => {
    const user = userEvent.setup()
    const { manageData, onSuccess } = renderEdit()

    await user.click(
      screen.getByRole('button', { name: 'actions.save.string' })
    )

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(manageData).toHaveBeenCalledWith(
      expect.objectContaining({ id: '1', name: 'Work' })
    )
  })

  it('disables the buttons while saving', async () => {
    const user = userEvent.setup()
    let resolve: (value: unknown) => void = () => {}
    const manageData = jest.fn(() => new Promise((r) => (resolve = r)))
    renderEdit(manageData)

    const save = screen.getByRole('button', { name: 'actions.save.string' })
    await user.click(save)

    await waitFor(() => expect(save).toBeDisabled())
    expect(
      screen.getByRole('button', { name: 'new.back_button.string' })
    ).toBeDisabled()

    resolve({})
    await waitFor(() => expect(save).toBeEnabled())
  })

  it('stays open when the server refuses the account', async () => {
    const user = userEvent.setup()
    const { onSuccess, manageData } = renderEdit(
      jest.fn().mockRejectedValue(new Error('refused'))
    )

    await user.click(
      screen.getByRole('button', { name: 'actions.save.string' })
    )

    await waitFor(() => expect(manageData).toHaveBeenCalled())
    expect(onSuccess).not.toHaveBeenCalled()
    expect(
      screen.getByRole('heading', { name: 'edit.title.string' })
    ).toBeInTheDocument()
  })

  it('has no header when embedded in a dialog', () => {
    renderEdit(undefined, { embedded: true })

    expect(
      screen.queryByRole('heading', { name: 'edit.title.string' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'edit.back_button.string' })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'new.back_button.string' })
    ).toBeInTheDocument()
  })
})
