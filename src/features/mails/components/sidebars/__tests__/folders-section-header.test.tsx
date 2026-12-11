import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FoldersSectionHeader from '../folders-section-header'

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))

jest.mock('next/navigation', () => ({
  useParams: jest.fn(() => ({ account: '0' })),
}))

jest.mock('@/components/ui/sidebar', () => ({
  SidebarGroupLabel: ({ children, ...props }: any) => (
    <div {...props}>{children}</div>
  ),
}))

jest.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => (
    <button onClick={onClick}>{children}</button>
  ),
}))

jest.mock('@/features/user-profile', () => ({
  useProfile: jest.fn(),
}))

jest.mock('@/features/mails/components/sidebars/create-folder-dialog', () => ({
  CreateFolderDialog: ({ open, accountId, parentPath }: any) =>
    open ? (
      <div data-testid="create-folder-dialog">
        {accountId}:{parentPath || 'root'}
      </div>
    ) : null,
}))

jest.mock('@/features/mails/components/sidebars/delegate-dialog', () => ({
  DelegateDialog: ({ open }: { open: boolean }) =>
    open ? <div data-testid="delegate-dialog" /> : null,
}))

jest.mock('@/features/mails/components/sidebars/purge-folder-dialog', () => ({
  PurgeFolderDialog: ({ open, folderName }: any) =>
    open ? <div data-testid="purge-mailbox-dialog">{folderName}</div> : null,
}))

import { useProfile } from '@/features/user-profile'
import { useParams } from 'next/navigation'

const mockProfile = (overrides = {}) => {
  ;(useProfile as jest.Mock).mockReturnValue({
    allMailboxes: [
      { id: '0', name: '', identities: [{ mail: 'jdoe@sogo.nu' }] },
      {
        id: '1',
        name: 'perso@gmail.com',
        identities: [{ mail: 'perso@gmail.com' }],
      },
    ],
    defaultIdentity: { mail: 'jdoe@sogo.nu' },
    mailPurgeAllow: false,
    ...overrides,
  })
}

describe('FoldersSectionHeader', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(useParams as jest.Mock).mockReturnValue({ account: '0' })
  })

  it('shows the folders title', () => {
    mockProfile()
    render(<FoldersSectionHeader />)
    expect(screen.getByText('folders.section.title.string')).toBeInTheDocument()
  })

  it('creates a top-level folder in the current mailbox', async () => {
    const user = userEvent.setup()
    ;(useParams as jest.Mock).mockReturnValue({ account: '1' })
    mockProfile()
    render(<FoldersSectionHeader />)

    await user.click(
      screen.getByRole('button', {
        name: 'account_switcher.new_folder.string',
      })
    )
    expect(screen.getByTestId('create-folder-dialog')).toHaveTextContent(
      '1:root'
    )
  })

  it('offers delegation on the primary mailbox', async () => {
    const user = userEvent.setup()
    mockProfile()
    render(<FoldersSectionHeader />)

    await user.click(screen.getByText('account_switcher.delegate.string'))
    expect(screen.getByTestId('delegate-dialog')).toBeInTheDocument()
  })

  it('has no actions menu on an external mailbox without purge', () => {
    ;(useParams as jest.Mock).mockReturnValue({ account: '1' })
    mockProfile()
    render(<FoldersSectionHeader />)

    expect(
      screen.queryByRole('button', {
        name: 'folders.section.actions.string',
      })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText('account_switcher.delegate.string')
    ).not.toBeInTheDocument()
  })

  it('purges the whole current mailbox when allowed', async () => {
    const user = userEvent.setup()
    mockProfile({ mailPurgeAllow: true })
    render(<FoldersSectionHeader />)

    await user.click(screen.getByText('account_switcher.purge.string'))
    expect(screen.getByTestId('purge-mailbox-dialog')).toHaveTextContent(
      'jdoe@sogo.nu'
    )
  })

  it('hides the purge entry when not allowed', () => {
    mockProfile()
    render(<FoldersSectionHeader />)
    expect(
      screen.queryByText('account_switcher.purge.string')
    ).not.toBeInTheDocument()
  })
})
