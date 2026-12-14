import { mailComposeReducer } from '@/features/mails/store'
import { useRouter } from '@/lib/i18n/navigation'
import { apiSlice } from '@/lib/redux/api/api-slice'
import { configureStore } from '@reduxjs/toolkit'
import { fireEvent, render, screen } from '@testing-library/react'
import { useParams, usePathname } from 'next/navigation'
import { Provider } from 'react-redux'
import { ImapMessagesList } from '../../mails-types'
import ListItemClassic from '../list-item-classic'

jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: jest.fn(),
  Link: ({
    children,
    href,
    onClick,
    className,
  }: {
    children: React.ReactNode
    href: string
    onClick?: React.MouseEventHandler<HTMLAnchorElement>
    className?: string
  }) => (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  ),
}))

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useParams: jest.fn(),
  usePathname: jest.fn(),
}))

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en-US',
}))

jest.mock('@/features/mails/hooks/use-current-folder', () => ({
  useCurrentFolder: jest.fn(() => ({ folderType: 'INBOX' })),
}))

jest.mock('@/features/mails/hooks/use-open-draft-on-click', () => ({
  useOpenDraftOnClick: jest.fn(() => ({
    openDraftIfNeeded: jest.fn(async () => false),
  })),
}))

jest.mock('../mail/mail-list-labels', () => ({
  __esModule: true,
  default: ({ flags }: { flags?: string[] }) => (
    <div data-testid="mail-list-labels">{(flags ?? []).join(',')}</div>
  ),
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

const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>
const mockUseParams = useParams as jest.MockedFunction<typeof useParams>
const mockUsePathname = usePathname as jest.MockedFunction<typeof usePathname>

describe('ListItemClassic', () => {
  const mockData: ImapMessagesList = {
    id: '1',
    subject: 'Test Subject',
    from: { name: 'John Doe', email: 'john@example.com' },
    to: [{ name: 'Recipient', email: 'recipient@example.com' }],
    date: new Date().toISOString(),
    seen: false,
    flagged: true,
    hasAttachment: true,
    snippet: 'Test snippet',
    answered: false,
    forwarded: false,
    deleted: false,
    priority: 3,
    mailType: [],
  }

  const mockOnHandleCheckboxClick = jest.fn()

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
    mockUseRouter.mockReturnValue({
      push: jest.fn(),
    } as any)
    mockUsePathname.mockReturnValue('/test-path')
    mockUseParams.mockReturnValue({})
    mockUseMailFolderLabel.mockReturnValue(undefined)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('should render correctly', () => {
    renderWithRedux(
      <ListItemClassic
        data={mockData}
        isSelected={false}
        onHandleCheckboxClick={mockOnHandleCheckboxClick}
      />
    )

    expect(screen.getByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('Test Subject')).toBeInTheDocument()
    expect(screen.getByText('Test snippet')).toBeInTheDocument()
    expect(screen.getByText('JD')).toBeInTheDocument() // Avatar fallback
  })

  it('passes mail flags to MailListLabels', () => {
    renderWithRedux(
      <ListItemClassic
        data={{ ...mockData, flags: ['Work', 'Friends'] }}
        isSelected={false}
        onHandleCheckboxClick={mockOnHandleCheckboxClick}
      />
    )
    expect(screen.getByTestId('mail-list-labels')).toHaveTextContent(
      'Work,Friends'
    )
  })

  it('should format date correctly', () => {
    const pastDate = new Date()
    pastDate.setDate(pastDate.getDate() - 10) // 10 days ago, not in current week
    const mockDataWithPastDate = { ...mockData, date: pastDate.toISOString() }

    renderWithRedux(
      <ListItemClassic
        data={mockDataWithPastDate}
        isSelected={false}
        onHandleCheckboxClick={mockOnHandleCheckboxClick}
      />
    )

    expect(
      screen.getByText(
        pastDate.toLocaleDateString([], { month: 'short', day: 'numeric' })
      )
    ).toBeInTheDocument()
  })

  it('should not show attachment icon when hasAttachment is false', () => {
    const mockDataNoAttachment = { ...mockData, hasAttachment: false }

    renderWithRedux(
      <ListItemClassic
        data={mockDataNoAttachment}
        isSelected={false}
        onHandleCheckboxClick={mockOnHandleCheckboxClick}
      />
    )

    expect(screen.queryByTestId('paperclip-icon')).not.toBeInTheDocument()
  })

  it('should not apply unread background', () => {
    renderWithRedux(
      <ListItemClassic
        data={mockData}
        isSelected={false}
        onHandleCheckboxClick={mockOnHandleCheckboxClick}
      />
    )

    expect(screen.getByText('John Doe').closest('div')).not.toHaveClass(
      'bg-primary/15'
    )
  })

  it('should use email initial when name is empty', () => {
    const mockDataNoName = {
      ...mockData,
      from: { name: '', email: 'john@example.com' },
    }

    renderWithRedux(
      <ListItemClassic
        data={mockDataNoName}
        isSelected={false}
        onHandleCheckboxClick={mockOnHandleCheckboxClick}
      />
    )

    expect(screen.getByText('J')).toBeInTheDocument()
  })

  it('calls onToggleFlag when star icon is clicked without navigating', () => {
    const onToggleFlag = jest.fn()
    const push = jest.fn()
    mockUseRouter.mockReturnValue({ push } as any)

    const { container } = renderWithRedux(
      <ListItemClassic
        data={mockData}
        isSelected={false}
        onHandleCheckboxClick={mockOnHandleCheckboxClick}
        onToggleFlag={onToggleFlag}
      />
    )

    const star = container.querySelector('svg.lucide-star')!
    fireEvent.click(star)

    expect(onToggleFlag).toHaveBeenCalledWith('1')
    expect(push).not.toHaveBeenCalled()
  })

  it('does not show a folder label by default', () => {
    renderWithRedux(
      <ListItemClassic
        data={mockData}
        isSelected={false}
        onHandleCheckboxClick={mockOnHandleCheckboxClick}
      />
    )
    expect(screen.queryByTestId('mail-folder-label')).not.toBeInTheDocument()
  })

  it('shows the folder label when a cross-folder search is active', () => {
    mockUseMailFolderLabel.mockReturnValue('Work')
    renderWithRedux(
      <ListItemClassic
        data={{ ...mockData, folder: 'INBOX/Work' }}
        isSelected={false}
        onHandleCheckboxClick={mockOnHandleCheckboxClick}
      />
    )
    expect(screen.getByTestId('mail-folder-label')).toHaveTextContent('Work')
  })
})
