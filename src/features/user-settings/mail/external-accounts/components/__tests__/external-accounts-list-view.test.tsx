import { MailboxSettings } from '@/features/user-settings/mail/external-accounts/store/mailboxes-form-types'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import ExternalAccountsListView from '../external-accounts-list-view'

// next-intl comes from the root __mocks__: t(key) returns the key.

jest.mock('@/components/ui/alert-dialog', () => ({
  AlertDialog: ({ children, open }: any) =>
    open ? <div role="alertdialog">{children}</div> : null,
  AlertDialogAction: ({ children, onClick, disabled }: any) => (
    <button onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  AlertDialogCancel: ({ children, disabled }: any) => (
    <button disabled={disabled}>{children}</button>
  ),
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h2>{children}</h2>,
}))

const server = (name: string) => ({
  server: `${name}.example.com`,
  port: 993,
  encryption: 'StartTLS' as const,
  password: 'secret',
  username: 'user',
  auth_mech: 'plain' as const,
})

const account = (id: string, name: string): MailboxSettings => ({
  id,
  name,
  mail_server: server('imap'),
  mail_outgoing: server('smtp'),
  identities: [],
  receipts: { enabled: false },
})

const accounts = [account('1', 'Work'), account('2', 'Personal')]

const renderList = (
  props: Partial<ComponentProps<typeof ExternalAccountsListView>> = {}
) => {
  const handlers = {
    onEdit: jest.fn(),
    onAdd: jest.fn(),
    deleteMailbox: jest.fn().mockResolvedValue({}),
  }
  render(<ExternalAccountsListView data={accounts} {...handlers} {...props} />)
  return handlers
}

describe('ExternalAccountsListView', () => {
  it('renders a titled card with one row per account', () => {
    renderList()

    expect(
      screen.getByRole('heading', { name: 'list.title.string' })
    ).toBeInTheDocument()
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Work')
    expect(items[0]).toHaveTextContent('list.server_summary.string')
    expect(items[1]).toHaveTextContent('Personal')
  })

  it('shows an empty state when there is no account', () => {
    renderList({ data: [] })

    expect(screen.getByText('list.empty.string')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('calls onAdd from the "Add account" button', async () => {
    const user = userEvent.setup()
    const { onAdd } = renderList()

    await user.click(
      screen.getByRole('button', { name: 'list.add_button.string' })
    )
    expect(onAdd).toHaveBeenCalled()
  })

  it('calls onEdit with the account id', async () => {
    const user = userEvent.setup()
    const { onEdit } = renderList()

    const editButtons = screen.getAllByRole('button', {
      name: 'list.edit_button_aria.string',
    })
    await user.click(editButtons[1])
    expect(onEdit).toHaveBeenCalledWith('2')
  })

  it('asks for confirmation before deleting, then deletes', async () => {
    const user = userEvent.setup()
    const { deleteMailbox } = renderList()

    await user.click(
      screen.getAllByRole('button', {
        name: 'list.delete_button_aria.string',
      })[0]
    )
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(deleteMailbox).not.toHaveBeenCalled()

    await user.click(
      screen.getByRole('button', { name: 'list.confirm_delete_button.string' })
    )
    expect(deleteMailbox).toHaveBeenCalledWith({ id: '1' })
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    )
  })

  it('keeps the confirmation open when the deletion fails', async () => {
    const user = userEvent.setup()
    const deleteMailbox = jest.fn().mockRejectedValue(new Error('boom'))
    renderList({ deleteMailbox })

    await user.click(
      screen.getAllByRole('button', {
        name: 'list.delete_button_aria.string',
      })[0]
    )
    await user.click(
      screen.getByRole('button', { name: 'list.confirm_delete_button.string' })
    )

    await waitFor(() =>
      expect(
        screen.getByRole('button', {
          name: 'list.confirm_delete_button.string',
        })
      ).toBeEnabled()
    )
    expect(deleteMailbox).toHaveBeenCalledWith({ id: '1' })
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('focuses "Add account" when shown again after creating', () => {
    renderList({ focusOnMount: { kind: 'add' } })

    expect(
      screen.getByRole('button', { name: 'list.add_button.string' })
    ).toHaveFocus()
  })

  it('focuses the edited row when shown again after editing', () => {
    renderList({ focusOnMount: { kind: 'edit', id: '2' } })

    expect(
      screen.getAllByRole('button', { name: 'list.edit_button_aria.string' })[1]
    ).toHaveFocus()
  })

  it('does not move the focus on first display', () => {
    renderList()

    expect(document.body).toHaveFocus()
  })
})
