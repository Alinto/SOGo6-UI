import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AccountSwitcher } from '../account-switcher'

// --- Mocks ---

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(
    () => (key: string, values?: Record<string, string>) =>
      values ? `${key} ${JSON.stringify(values)}` : key
  ),
}))

jest.mock('next/navigation', () => ({
  useParams: jest.fn(() => ({ account: '0' })),
}))

jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}))

jest.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children, side }: any) => (
    <div data-testid="menu" data-side={side}>
      {children}
    </div>
  ),
  DropdownMenuLabel: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} aria-current={props['aria-current']}>
      {children}
    </button>
  ),
  DropdownMenuSeparator: () => <hr />,
}))

const mockUseGetFoldersQuery = jest.fn()
jest.mock('@/features/mails/store/mails-api', () => ({
  useGetFoldersQuery: (args: { accountId: string }) =>
    mockUseGetFoldersQuery(args),
}))

jest.mock('@/features/user-profile', () => ({
  useProfile: jest.fn(),
}))

jest.mock(
  '@/features/user-settings/mail/external-accounts/components/add-external-account-dialog',
  () => ({
    AddExternalAccountDialog: ({ open }: { open: boolean }) =>
      open ? <div data-testid="add-external-account-dialog" /> : null,
  })
)

jest.mock('@/features/mails/components/sidebars/delegate-dialog', () => ({
  DelegateDialog: ({ open }: { open: boolean }) =>
    open ? <div data-testid="delegate-dialog" /> : null,
}))

jest.mock('@/features/mails/components/sidebars/purge-folder-dialog', () => ({
  PurgeFolderDialog: ({ open, accountId, folderName }: any) =>
    open ? (
      <div data-testid="purge-mailbox-dialog">
        {accountId}:{folderName}
      </div>
    ) : null,
}))

// --- Imports after mocks ---

import { useProfile } from '@/features/user-profile'
import { useRouter } from '@/lib/i18n/navigation'
import { useParams } from 'next/navigation'

// --- Helpers ---

const primary = { id: '0', name: '', identities: [{ mail: 'jdoe@sogo.nu' }] }
const external = {
  id: '1',
  name: 'perso@gmail.com',
  identities: [{ mail: 'perso@gmail.com' }],
}

const mockProfile = (overrides = {}) => {
  ;(useProfile as jest.Mock).mockReturnValue({
    allMailboxes: [primary, external],
    defaultIdentity: { mail: 'jdoe@sogo.nu' },
    canAddExternalAccount: false,
    mailPurgeAllow: false,
    isLoading: false,
    ...overrides,
  })
}

// --- Tests ---

describe('AccountSwitcher', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(useRouter as jest.Mock).mockReturnValue({ push: jest.fn() })
    ;(useParams as jest.Mock).mockReturnValue({ account: '0' })
    mockUseGetFoldersQuery.mockReturnValue({ data: undefined })
  })

  describe('Visibility', () => {
    it('renders nothing while the profile loads', () => {
      mockProfile({ isLoading: true })
      const { container } = render(<AccountSwitcher />)
      expect(container).toBeEmptyDOMElement()
    })

    it('renders nothing on a lone external mailbox without actions', () => {
      ;(useParams as jest.Mock).mockReturnValue({ account: '1' })
      mockProfile({ allMailboxes: [external] })
      const { container } = render(<AccountSwitcher />)
      expect(container).toBeEmptyDOMElement()
    })

    it('shows on a lone primary mailbox, for the delegation', () => {
      mockProfile({ allMailboxes: [primary] })
      render(<AccountSwitcher />)
      expect(screen.getByTestId('mailbox-switcher')).toBeInTheDocument()
    })

    it('shows with a single mailbox when an account can be added', () => {
      mockProfile({ allMailboxes: [primary], canAddExternalAccount: true })
      render(<AccountSwitcher />)
      expect(screen.getByTestId('mailbox-switcher')).toBeInTheDocument()
    })

    it('shows with several mailboxes', () => {
      mockProfile()
      render(<AccountSwitcher />)
      expect(screen.getByTestId('mailbox-switcher')).toBeInTheDocument()
    })
  })

  describe('Trigger', () => {
    it('names the current mailbox as a switcher', () => {
      mockProfile()
      render(<AccountSwitcher />)
      expect(
        screen.getByRole('button', {
          name: 'account_switcher.trigger.string {"email":"jdoe@sogo.nu"}',
        })
      ).toBeInTheDocument()
    })

    it('shows the mailbox of the URL', () => {
      ;(useParams as jest.Mock).mockReturnValue({ account: '1' })
      mockProfile()
      render(<AccountSwitcher />)
      expect(
        screen.getByRole('button', {
          name: 'account_switcher.trigger.string {"email":"perso@gmail.com"}',
        })
      ).toBeInTheDocument()
    })

    it('opens its menu upwards', () => {
      mockProfile()
      render(<AccountSwitcher />)
      expect(screen.getByTestId('menu')).toHaveAttribute('data-side', 'top')
    })
  })

  describe('Menu', () => {
    it('lists every mailbox and marks the current one', () => {
      mockProfile()
      render(<AccountSwitcher />)

      const current = screen
        .getAllByText('jdoe@sogo.nu')
        .map((el) => el.closest('button[aria-current]'))
        .find(Boolean)
      expect(current).toHaveAttribute('aria-current', 'true')
      expect(
        screen.getByText('perso@gmail.com').closest('button')
      ).not.toHaveAttribute('aria-current')
    })

    it('tells the main mailbox from the external accounts', () => {
      mockProfile()
      render(<AccountSwitcher />)

      expect(
        screen.getByText('account_switcher.primary.string')
      ).toBeInTheDocument()
      expect(
        screen.getByText('account_switcher.external.string')
      ).toBeInTheDocument()
    })

    it('shows the INBOX unread count of each mailbox', () => {
      mockUseGetFoldersQuery.mockImplementation(({ accountId }) => ({
        data: [
          {
            path: 'INBOX',
            type: 'INBOX',
            unseen_count: accountId === '0' ? 4 : 150,
          },
        ],
      }))
      mockProfile()
      render(<AccountSwitcher />)

      expect(screen.getByText('4')).toBeInTheDocument()
      expect(screen.getByText('99+')).toBeInTheDocument()
    })

    it('navigates to the INBOX of the chosen mailbox', async () => {
      const user = userEvent.setup()
      const mockPush = jest.fn()
      ;(useRouter as jest.Mock).mockReturnValue({ push: mockPush })
      mockProfile()
      render(<AccountSwitcher />)

      await user.click(screen.getByText('perso@gmail.com').closest('button')!)
      expect(mockPush).toHaveBeenCalledWith('/u/1/INBOX')
    })

    it('hides "add account" when not allowed', () => {
      mockProfile()
      render(<AccountSwitcher />)
      expect(
        screen.queryByText('account_switcher.add_account.string')
      ).not.toBeInTheDocument()
    })

    it('opens the add account dialog without leaving the page', async () => {
      const user = userEvent.setup()
      const mockPush = jest.fn()
      ;(useRouter as jest.Mock).mockReturnValue({ push: mockPush })
      mockProfile({ canAddExternalAccount: true })
      render(<AccountSwitcher />)

      await user.click(
        screen
          .getByText('account_switcher.add_account.string')
          .closest('button')!
      )

      expect(
        screen.getByTestId('add-external-account-dialog')
      ).toBeInTheDocument()
      expect(mockPush).not.toHaveBeenCalled()
    })
  })
})

describe('AccountSwitcher mailbox actions', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(useRouter as jest.Mock).mockReturnValue({ push: jest.fn() })
    ;(useParams as jest.Mock).mockReturnValue({ account: '0' })
    mockUseGetFoldersQuery.mockReturnValue({ data: undefined })
  })

  it('offers delegation on the primary mailbox', async () => {
    const user = userEvent.setup()
    mockProfile()
    render(<AccountSwitcher />)

    await user.click(screen.getByText('account_switcher.delegate.string'))
    expect(screen.getByTestId('delegate-dialog')).toBeInTheDocument()
  })

  it('hides delegation on an external mailbox', () => {
    ;(useParams as jest.Mock).mockReturnValue({ account: '1' })
    mockProfile()
    render(<AccountSwitcher />)
    expect(
      screen.queryByText('account_switcher.delegate.string')
    ).not.toBeInTheDocument()
  })

  it('purges the whole current mailbox when allowed', async () => {
    const user = userEvent.setup()
    ;(useParams as jest.Mock).mockReturnValue({ account: '1' })
    mockProfile({ mailPurgeAllow: true })
    render(<AccountSwitcher />)

    await user.click(screen.getByText('account_switcher.purge.string'))
    expect(screen.getByTestId('purge-mailbox-dialog')).toHaveTextContent(
      '1:perso@gmail.com'
    )
  })

  it('hides the purge entry when not allowed', () => {
    mockProfile()
    render(<AccountSwitcher />)
    expect(
      screen.queryByText('account_switcher.purge.string')
    ).not.toBeInTheDocument()
  })
})
