import { mailComposeReducer } from '@/features/mails/store'
import { apiSlice } from '@/lib/redux/api/api-slice'
import { configureStore } from '@reduxjs/toolkit'
import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import ListItemDesktop from '../list-item-desktop'

// ── Mocks ──────────────────────────────────────────────────────────────────
jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useParams: jest.fn(() => ({ mail_id: '456' })),
}))

jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn() })),
  usePathname: jest.fn(() => '/u/test@example.com/inbox'),
  Link: ({
    children,
    href,
    onClick,
    className,
    tabIndex,
  }: {
    children: React.ReactNode
    href: string
    onClick?: React.MouseEventHandler<HTMLAnchorElement>
    className?: string
    tabIndex?: number
  }) => (
    <a href={href} onClick={onClick} className={className} tabIndex={tabIndex}>
      {children}
    </a>
  ),
}))

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
  useLocale: () => 'en-US',
}))

jest.mock('@/components/ui/avatar', () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarImage: () => (
    // eslint-disable-next-line @next/next/no-img-element
    <img data-testid="avatar-image" alt="" />
  ),
  AvatarFallback: ({ children }: any) => (
    <div data-testid="avatar-fallback">{children}</div>
  ),
}))

jest.mock('@/components/ui/checkbox', () => ({
  Checkbox: ({ checked, onClick }: any) => (
    <input
      type="checkbox"
      data-testid="checkbox"
      checked={checked}
      onClick={onClick}
      onChange={() => {}}
    />
  ),
}))

jest.mock('@/components/ui/separator', () => ({
  Separator: () => <hr data-testid="separator" />,
}))

jest.mock('@/components/ui/tooltip', () => ({
  TooltipWrapper: ({ children, content }: any) => (
    <div data-testid="tooltip-wrapper" data-content={content}>
      {children}
    </div>
  ),
}))

jest.mock('@/components/ui/buttons/tooltip-button', () => ({
  TooltipButton: ({ children, tooltip, onClick, type, tabIndex }: any) => (
    <button
      type={type}
      data-tooltip={tooltip}
      onClick={onClick}
      tabIndex={tabIndex}
    >
      {children}
    </button>
  ),
}))

jest.mock('lucide-react', () => ({
  Paperclip: () => <span data-testid="paperclip-icon">📎</span>,
  Star: () => <span data-testid="star-icon">⭐</span>,
  Mail: () => <span data-testid="mail-icon" />,
  MailOpen: () => <span data-testid="mail-open-icon" />,
  Trash2: () => <span data-testid="trash-icon" />,
  Archive: () => <span data-testid="archive-icon" />,
  Calendar: () => <span data-testid="calendar-icon" />,
  ChevronsUp: () => <span data-testid="chevrons-up-icon" />,
  Forward: () => <span data-testid="forward-icon" />,
  Reply: () => <span data-testid="reply-icon" />,
  User: () => <span data-testid="user-icon" />,
  Inbox: () => <span data-testid="inbox-icon" />,
  ShieldX: () => <span data-testid="shield-x-icon" />,
}))

jest.mock('../list-item-utils', () => ({
  formatDate: jest.fn(() => 'Dec 18'),
  formatFullDate: jest.fn(() => 'Thursday, December 18, 2025 at 10:00 AM'),
}))

jest.mock('../mail/mail-list-labels', () => ({
  __esModule: true,
  default: ({ flags }: { flags?: string[] }) => (
    <div data-testid="mail-list-labels">{(flags ?? []).join(',')}</div>
  ),
}))

jest.mock('@/features/mails/hooks/use-current-folder', () => ({
  useCurrentFolder: jest.fn(() => ({ folderType: 'INBOX' })),
}))

const mockUseMailFolderLabel = jest.fn<string | undefined, unknown[]>()
jest.mock('@/features/mails/hooks/use-mail-folder-label', () => ({
  useMailFolderLabel: (...args: unknown[]) => mockUseMailFolderLabel(...args),
}))

jest.mock('../mail/mail-folder-label', () => ({
  __esModule: true,
  default: ({ name }: { name: string }) => (
    <div data-testid="mail-folder-label">{name}</div>
  ),
}))

jest.mock('@/features/mails/hooks/use-open-draft-on-click', () => ({
  useOpenDraftOnClick: jest.fn(() => ({
    openDraftIfNeeded: jest.fn(async () => false),
  })),
}))

// ── Setup ──────────────────────────────────────────────────────────────────
const mockData = {
  id: '123',
  subject: 'Test Email Subject',
  from: { name: 'John Doe', email: 'john@example.com' },
  to: [{ name: 'Jane Smith', email: 'jane@example.com' }],
  date: new Date().toISOString(),
  seen: false,
  flagged: false,
  hasAttachment: true,
  snippet: 'This is a test email snippet',
  answered: false,
  forwarded: false,
  deleted: false,
  priority: 3,
  mailType: [] as string[],
}

const defaultProps = {
  data: mockData,
  isSelected: false,
  onHandleCheckboxClick: jest.fn(),
}

const createTestStore = () =>
  configureStore({
    reducer: {
      mailCompose: mailComposeReducer,
      [apiSlice.reducerPath]: apiSlice.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(apiSlice.middleware),
  })

const renderWithRedux = (ui: React.ReactElement) =>
  render(<Provider store={createTestStore()}>{ui}</Provider>)

beforeEach(() => {
  jest.clearAllMocks()
  mockUseMailFolderLabel.mockReturnValue(undefined)
})

// ── Tests ──────────────────────────────────────────────────────────────────
describe('ListItemDesktop', () => {
  it('renders sender name and subject', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} />)
    expect(screen.getByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('Test Email Subject')).toBeInTheDocument()
  })

  it('has the full date and the states in the name of its link', () => {
    renderWithRedux(
      <ListItemDesktop
        {...defaultProps}
        isSelected
        data={{ ...mockData, deleted: true }}
      />
    )
    const link = screen.getByRole('link')
    expect(link).toHaveTextContent('Thursday, December 18, 2025 at 10:00 AM')
    expect(link).toHaveTextContent('row.deleted.string')
    expect(link).toHaveTextContent('row.selected.string')
  })

  it('leaves the tab order with all its buttons when not the current row', () => {
    renderWithRedux(
      <ListItemDesktop
        {...defaultProps}
        tabIndex={-1}
        onToggleRead={jest.fn()}
        onDelete={jest.fn()}
        onArchive={jest.fn()}
        onSpam={jest.fn()}
        onMoveToInbox={jest.fn()}
      />
    )
    const controls = [
      screen.getByRole('link'),
      ...screen.getAllByRole('button'),
    ]
    expect(controls).toHaveLength(7)
    controls.forEach((control) =>
      expect(control).toHaveAttribute('tabindex', '-1')
    )
    expect(
      screen.getByRole('checkbox', { name: /select_mail/ })
    ).toHaveAttribute('tabindex', '-1')
  })

  it('renders avatar with sender initial', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} />)
    expect(screen.getByTestId('avatar-fallback')).toHaveTextContent('JD')
  })

  it('shows attachment icon when hasAttachment is true', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} />)
    expect(screen.getByTestId('paperclip-icon')).toBeInTheDocument()
  })

  it('hides attachment icon when hasAttachment is false', () => {
    renderWithRedux(
      <ListItemDesktop
        {...defaultProps}
        data={{ ...mockData, hasAttachment: false }}
      />
    )
    expect(screen.queryByTestId('paperclip-icon')).not.toBeInTheDocument()
  })

  it('shows checkbox when isSelected is true', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} isSelected />)
    expect(screen.getByTestId('mail-list-item-checkbox')).toBeInTheDocument()
  })

  it('passes mail flags to MailListLabels', () => {
    renderWithRedux(
      <ListItemDesktop
        {...defaultProps}
        data={{ ...mockData, flags: ['Work', 'Important'] }}
      />
    )
    expect(screen.getByTestId('mail-list-labels')).toHaveTextContent(
      'Work,Important'
    )
  })

  it('shows action buttons on hover', () => {
    renderWithRedux(
      <ListItemDesktop
        {...defaultProps}
        onDelete={jest.fn()}
        onArchive={jest.fn()}
      />
    )
    const container = screen.getByText('John Doe').closest('div')!
    fireEvent.mouseEnter(container)
    expect(screen.getByTestId('trash-icon')).toBeInTheDocument()
    expect(screen.getByTestId('archive-icon')).toBeInTheDocument()
  })

  it('shows checkbox on hover', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} />)
    const container = screen.getByText('John Doe').closest('div')!
    fireEvent.mouseEnter(container)
    expect(screen.getByTestId('mail-list-item-checkbox')).toBeInTheDocument()
  })

  it('hides checkbox on mouse leave', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} />)
    const container = screen.getByText('John Doe').closest('div')!
    fireEvent.mouseEnter(container)
    fireEvent.mouseLeave(container)
    expect(screen.queryByTestId('mail-list-item-checkbox')).toBeInTheDocument()
  })

  it('calls onHandleCheckboxClick when checkbox clicked', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} isSelected />)
    fireEvent.click(screen.getByTestId('mail-list-item-checkbox'))
    expect(defaultProps.onHandleCheckboxClick).toHaveBeenCalledWith(
      expect.any(Object),
      mockData
    )
  })

  it('applies font-semibold for unread emails', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} />)
    expect(screen.getByText('John Doe')).toHaveClass('font-semibold')
  })

  it('applies normal weight and no unread dot for read emails', () => {
    const { container } = renderWithRedux(
      <ListItemDesktop {...defaultProps} data={{ ...mockData, seen: true }} />
    )
    expect(screen.getByText('John Doe')).toHaveClass('font-normal')
    expect(container.querySelector('.bg-unread')).toBeNull()
  })

  it('shows the unread dot for unread emails', () => {
    const { container } = renderWithRedux(
      <ListItemDesktop {...defaultProps} data={{ ...mockData, seen: false }} />
    )
    expect(container.querySelector('.bg-unread')).toBeInTheDocument()
  })

  it('puts the full date in the date tooltip', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} />)
    expect(screen.getByText('Dec 18').closest('[title]')).toHaveAttribute(
      'title',
      'Thursday, December 18, 2025 at 10:00 AM'
    )
  })

  it('falls back to email when name is empty', () => {
    renderWithRedux(
      <ListItemDesktop
        {...defaultProps}
        data={{ ...mockData, from: { name: '', email: 'john@example.com' } }}
      />
    )
    expect(screen.getByText('john@example.com')).toBeInTheDocument()
  })

  it('renders separator', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} />)
    expect(screen.getByTestId('separator')).toBeInTheDocument()
  })

  it('calls onToggleFlag when star icon is clicked without navigating', () => {
    const onToggleFlag = jest.fn()
    renderWithRedux(
      <ListItemDesktop {...defaultProps} onToggleFlag={onToggleFlag} />
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'mark_important.string' })
    )
    expect(onToggleFlag).toHaveBeenCalledWith('123')
  })

  it('exposes the message as a named link outside the checkbox and star', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} />)
    const link = screen.getByRole('link', {
      name: /John Doe.*Test Email Subject.*row\.unread\.string.*row\.attachment\.string/,
    })
    expect(link).toHaveAttribute('href', '/u///123')
    expect(link).not.toContainElement(
      screen.getByTestId('mail-list-item-checkbox')
    )
    const star = screen.getByRole('button', { name: 'mark_important.string' })
    expect(link).not.toContainElement(star)
    expect(star).toHaveAttribute('aria-pressed', 'false')
  })

  it('includes priority, invitation, contact, reply and forward in the link name', () => {
    renderWithRedux(
      <ListItemDesktop
        {...defaultProps}
        data={{
          ...mockData,
          priority: 1,
          mailType: ['event', 'contact'],
          answered: true,
          forwarded: true,
        }}
      />
    )
    expect(
      screen.getByRole('link', {
        name: /priority\.highest\.string.*row\.invitation\.string.*row\.contact\.string.*row\.replied\.string.*row\.forwarded\.string/,
      })
    ).toBeInTheDocument()
  })

  it('shows a "highest priority" tooltip on the priority icon for priority 1', () => {
    renderWithRedux(
      <ListItemDesktop {...defaultProps} data={{ ...mockData, priority: 1 }} />
    )
    expect(screen.getByTestId('chevrons-up-icon')).toBeInTheDocument()
    expect(
      screen
        .getByTestId('chevrons-up-icon')
        .closest('[data-testid="tooltip-wrapper"]')
    ).toHaveAttribute('data-content', 'priority.highest.string')
  })

  it('shows a "high priority" tooltip on the priority icon for priority 2', () => {
    renderWithRedux(
      <ListItemDesktop {...defaultProps} data={{ ...mockData, priority: 2 }} />
    )
    expect(
      screen
        .getByTestId('chevrons-up-icon')
        .closest('[data-testid="tooltip-wrapper"]')
    ).toHaveAttribute('data-content', 'priority.high.string')
  })

  it('hides the priority icon for normal priority', () => {
    renderWithRedux(
      <ListItemDesktop {...defaultProps} data={{ ...mockData, priority: 3 }} />
    )
    expect(screen.queryByTestId('chevrons-up-icon')).not.toBeInTheDocument()
  })

  it('does not show a folder label by default', () => {
    renderWithRedux(<ListItemDesktop {...defaultProps} />)
    expect(screen.queryByTestId('mail-folder-label')).not.toBeInTheDocument()
  })

  it('shows the folder label when a cross-folder search is active', () => {
    mockUseMailFolderLabel.mockReturnValue('Work')
    renderWithRedux(
      <ListItemDesktop
        {...defaultProps}
        data={{ ...mockData, folder: 'INBOX/Work' }}
      />
    )
    expect(screen.getByTestId('mail-folder-label')).toHaveTextContent('Work')
  })
})
