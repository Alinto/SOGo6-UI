import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MailExternalAccountSettings from '../index'
import {
  useCreateUserMailboxMutation,
  useDeleteUserMailboxMutation,
  useGetUserMailboxesQuery,
  useUpdateUserMailboxMutation,
} from '../store/mailboxes-api'

// next-intl comes from the root __mocks__: t(key) returns the key.

jest.mock('../store/mailboxes-api', () => ({
  useCreateUserMailboxMutation: jest.fn(),
  useDeleteUserMailboxMutation: jest.fn(),
  useGetUserMailboxesQuery: jest.fn(),
  useUpdateUserMailboxMutation: jest.fn(),
}))

jest.mock('../components/external-accounts-list-view', () => ({
  __esModule: true,
  default: ({ onEdit, onAdd, data, deleteMailbox, focusOnMount }: any) => (
    <div data-testid="list-view" data-focus={JSON.stringify(focusOnMount)}>
      <button onClick={onAdd}>add</button>
      {data.map((account: any) => (
        <button key={account.id} onClick={() => onEdit(account.id)}>
          {`edit ${account.name}`}
        </button>
      ))}
      <button onClick={() => deleteMailbox({ id: data[0].id })}>delete</button>
      <span data-testid="count">{data.length}</span>
    </div>
  ),
}))

jest.mock('../components/external-accounts-edit-form', () => ({
  __esModule: true,
  default: ({ mode, data, onBack, onSuccess, manageData }: any) => (
    <div data-testid="edit-form" data-mode={mode}>
      <span data-testid="form-account">{data?.name ?? ''}</span>
      <button onClick={onBack}>back</button>
      <button
        onClick={async () => {
          await manageData({ id: data?.id, name: 'x' })
          onSuccess?.()
        }}
      >
        save
      </button>
    </div>
  ),
}))

const mailbox = (id: string, name: string) => ({
  id,
  name,
  mail_server: { server: 'imap.example.com', username: 'user' },
  mail_outgoing: { server: 'smtp.example.com', username: 'user' },
  identities: [],
  receipts: { enabled: false },
})

const mutation = (unwrapResult: Promise<unknown> = Promise.resolve({})) => {
  const trigger = jest.fn(() => ({ unwrap: () => unwrapResult }))
  return trigger
}

describe('MailExternalAccountSettings', () => {
  let update: jest.Mock
  let create: jest.Mock
  let remove: jest.Mock

  beforeEach(() => {
    jest.clearAllMocks()
    update = mutation()
    create = mutation()
    remove = mutation()
    ;(useUpdateUserMailboxMutation as jest.Mock).mockReturnValue([update])
    ;(useCreateUserMailboxMutation as jest.Mock).mockReturnValue([create])
    ;(useDeleteUserMailboxMutation as jest.Mock).mockReturnValue([remove])
    ;(useGetUserMailboxesQuery as jest.Mock).mockReturnValue({
      data: {
        data: [
          mailbox('0', 'Main'),
          mailbox('1', 'Work'),
          mailbox('2', 'Personal'),
        ],
      },
      error: undefined,
      isLoading: false,
    })
  })

  it('lists the external accounts, without the main mailbox (id 0)', () => {
    render(<MailExternalAccountSettings />)

    expect(screen.getByTestId('list-view')).toBeInTheDocument()
    expect(screen.getByTestId('count')).toHaveTextContent('2')
    expect(screen.queryByText('edit Main')).not.toBeInTheDocument()
  })

  it('shows a skeleton while loading', () => {
    ;(useGetUserMailboxesQuery as jest.Mock).mockReturnValue({
      data: undefined,
      error: undefined,
      isLoading: true,
    })
    render(<MailExternalAccountSettings />)

    expect(screen.queryByTestId('list-view')).not.toBeInTheDocument()
  })

  it('shows the load error of the block', () => {
    ;(useGetUserMailboxesQuery as jest.Mock).mockReturnValue({
      data: undefined,
      error: { status: 500 },
      isLoading: false,
    })
    render(<MailExternalAccountSettings />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'errors.load_failed.string'
    )
    expect(screen.queryByTestId('list-view')).not.toBeInTheDocument()
  })

  it('shows an empty list when there is no data', () => {
    ;(useGetUserMailboxesQuery as jest.Mock).mockReturnValue({
      data: undefined,
      error: undefined,
      isLoading: false,
    })
    render(<MailExternalAccountSettings />)

    expect(screen.getByTestId('count')).toHaveTextContent('0')
  })

  it('opens the create form, then goes back focusing "Add account"', async () => {
    const user = userEvent.setup()
    render(<MailExternalAccountSettings />)

    await user.click(screen.getByRole('button', { name: 'add' }))
    expect(screen.getByTestId('edit-form')).toHaveAttribute(
      'data-mode',
      'create'
    )

    await user.click(screen.getByRole('button', { name: 'back' }))
    expect(screen.getByTestId('list-view')).toHaveAttribute(
      'data-focus',
      JSON.stringify({ kind: 'add' })
    )
  })

  it('opens the edit form of the chosen account', async () => {
    const user = userEvent.setup()
    render(<MailExternalAccountSettings />)

    await user.click(screen.getByRole('button', { name: 'edit Personal' }))

    expect(screen.getByTestId('edit-form')).toHaveAttribute('data-mode', 'edit')
    expect(screen.getByTestId('form-account')).toHaveTextContent('Personal')
  })

  it('updates the account and returns to the list, focusing its row', async () => {
    const user = userEvent.setup()
    render(<MailExternalAccountSettings />)

    await user.click(screen.getByRole('button', { name: 'edit Work' }))
    await user.click(screen.getByRole('button', { name: 'save' }))

    expect(update).toHaveBeenCalledWith({ id: '1', name: 'x' })
    await waitFor(() =>
      expect(screen.getByTestId('list-view')).toHaveAttribute(
        'data-focus',
        JSON.stringify({ kind: 'edit', id: '1' })
      )
    )
  })

  it('creates the account and returns to the list', async () => {
    const user = userEvent.setup()
    render(<MailExternalAccountSettings />)

    await user.click(screen.getByRole('button', { name: 'add' }))
    await user.click(screen.getByRole('button', { name: 'save' }))

    expect(create).toHaveBeenCalled()
    await waitFor(() =>
      expect(screen.getByTestId('list-view')).toBeInTheDocument()
    )
  })

  it('deletes through the delete mutation', async () => {
    const user = userEvent.setup()
    render(<MailExternalAccountSettings />)

    await user.click(screen.getByRole('button', { name: 'delete' }))

    expect(remove).toHaveBeenCalledWith({ id: '1' })
  })
})
