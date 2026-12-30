import '@testing-library/jest-dom'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import MessagesList from '../list'

// ── Mocks ──────────────────────────────────────────────────────────────────
jest.mock('@/hooks/use-mobile', () => ({ useIsMobile: jest.fn() }))
jest.mock('next/navigation', () => ({
  useParams: jest.fn(),
  usePathname: () => '/fr/u/0/INBOX',
}))
jest.mock('next-intl', () => ({ useTranslations: jest.fn() }))
let mockSelectedIds: string[] = []
jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: jest.fn(() => jest.fn()),
  useAppSelector: jest.fn(
    (fn: (s: { mailLayout: { selectedMailIds: string[] } }) => string[]) =>
      fn({ mailLayout: { selectedMailIds: mockSelectedIds } })
  ),
}))
jest.mock('@/lib/utils', () => ({
  cn: (...c: unknown[]) => c.filter(Boolean).join(' '),
}))
jest.mock('../utils', () => ({ nameSelector: jest.fn() }))

jest.mock('@/components/ui/checkbox', () => ({
  Checkbox: ({ checked, onCheckedChange }: any) => (
    <input
      type="checkbox"
      data-testid="checkbox"
      checked={checked === true}
      ref={(el) => {
        if (el) el.indeterminate = checked === 'indeterminate'
      }}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
    />
  ),
}))
jest.mock('@/components/ui/tooltip', () => ({
  TooltipProvider: ({ children }: any) => <>{children}</>,
}))
jest.mock('@/components/dnd/draggable', () => ({
  __esModule: true,
  default: ({ children, id, data }: any) => (
    <div
      data-testid="draggable"
      data-id={id}
      data-type={data?.type}
      data-folder={data?.folder}
      data-sources={JSON.stringify(data?.sources ?? null)}
    >
      {children}
    </div>
  ),
}))
jest.mock('@dnd-kit/core', () => ({
  useDndContext: () => ({ active: null }),
}))
const mockDeleteMail = jest.fn().mockResolvedValue(true)
const mockToggleRead = jest.fn().mockResolvedValue(undefined)
const mockToggleFlag = jest.fn()
const mockArchiveMail = jest.fn()
const mockMarkSpam = jest.fn()
const mockMarkHam = jest.fn()
jest.mock('../../hooks/use-mail-item-actions', () => ({
  useMailItemActions: jest.fn(() => ({
    deleteMail: mockDeleteMail,
    toggleRead: mockToggleRead,
    archiveMail: mockArchiveMail,
    markSpam: mockMarkSpam,
    isJunk: false,
    folderType: 'INBOX',
    toggleFlag: mockToggleFlag,
    markHam: mockMarkHam,
  })),
}))
jest.mock('../../store/mails-api', () => ({
  useGetFoldersQuery: () => ({
    data: [
      {
        name: 'INBOX',
        path: 'INBOX',
        type: 'INBOX',
        children: [
          {
            name: 'Projets',
            path: 'INBOX/Projets',
            type: 'NORMAL',
            children: [],
          },
        ],
      },
      { name: 'Junk', path: 'Junk', type: 'JUNK', children: [] },
    ],
  }),
}))
const mockBatchDelete = jest.fn().mockResolvedValue(true)
jest.mock('../../hooks/use-mail-batch-actions', () => ({
  useMailBatchActions: () => ({ batchDelete: mockBatchDelete }),
}))
jest.mock('../../hooks/use-folder-permissions', () => ({
  useFolderPermissionsResolver: () => ({
    forFolder: () =>
      require('../../utils/folder-permissions').FULL_FOLDER_PERMISSIONS,
    forFolders: () =>
      require('../../utils/folder-permissions').FULL_FOLDER_PERMISSIONS,
  }),
}))
jest.mock('../list-item', () => ({
  __esModule: true,
  default: ({
    data,
    onDelete,
    onArchive,
    onSpam,
    onMoveToInbox,
    onToggleRead,
    onToggleFlag,
  }: any) => (
    <div data-testid="list-item" data-id={data.id}>
      {onDelete && <button onClick={() => onDelete(data.id)}>delete</button>}
      {onArchive && <button onClick={() => onArchive(data.id)}>archive</button>}
      {onSpam && <button onClick={() => onSpam(data.id)}>spam</button>}
      {onMoveToInbox && (
        <button onClick={() => onMoveToInbox(data.id)}>ham</button>
      )}
      {onToggleRead && (
        <button onClick={() => onToggleRead(data.id)}>read</button>
      )}
      {onToggleFlag && (
        <button onClick={() => onToggleFlag(data.id)}>flag</button>
      )}
    </div>
  ),
}))
jest.mock('../list-item-classic', () => ({
  __esModule: true,
  default: ({ data }: any) => (
    <div data-testid="list-item-classic" data-id={data.id} />
  ),
}))
jest.mock('../mail/mail-action-bar', () => ({
  __esModule: true,
  default: ({ actions, onAction }: any) => (
    <div data-testid="mail-actions-bar">
      {actions.map((a: any, i: number) => (
        <button
          key={a.id}
          data-testid={`action-${a.id}`}
          onClick={() => onAction?.(i, a)}
        >
          {a.title}
        </button>
      ))}
    </div>
  ),
}))
jest.mock('../list/list-filter', () => ({
  __esModule: true,
  default: () => <div data-testid="list-filter" />,
}))
jest.mock('../list/list-filter-dropdown', () => ({
  __esModule: true,
  default: () => <div data-testid="list-filter-dropdown" />,
}))
jest.mock('../list/list-pagination', () => ({
  __esModule: true,
  default: () => <div data-testid="list-pagination" />,
}))
jest.mock('../list/list-display-menu', () => ({
  __esModule: true,
  default: () => <div data-testid="list-display-menu" />,
}))
jest.mock('../skeletons/list-skeleton', () => ({
  __esModule: true,
  default: () => <div data-testid="skeleton" />,
}))
jest.mock('@/features/offline/hooks/use-open-mail-from-list', () => ({
  useOpenMailFromList: jest.fn(() => ({
    openMail: jest.fn(),
    unavailable: false,
    dismissUnavailable: jest.fn(),
  })),
}))
jest.mock('@/features/offline/components/offline-unavailable', () => ({
  __esModule: true,
  default: () => <div data-testid="offline-unavailable" />,
}))

// ── Setup ──────────────────────────────────────────────────────────────────
const mockUseIsMobile = require('@/hooks/use-mobile').useIsMobile
const mockUseParams = require('next/navigation').useParams
const mockUseTranslations = require('next-intl').useTranslations
const mockNameSelector = require('../utils').nameSelector
const mockUseOpenMailFromList =
  require('@/features/offline/hooks/use-open-mail-from-list').useOpenMailFromList

const items = [
  {
    id: '1',
    subject: 'Mail 1',
    from: { name: 'A', email: 'a@a.com' },
    to: [],
    date: '2024-01-01',
    seen: false,
    flagged: false,
    hasAttachment: false,
    snippet: '',
    answered: false,
    forwarded: false,
    deleted: false,
    priority: 3,
    mailType: [],
  },
  {
    id: '2',
    subject: 'Mail 2',
    from: { name: 'B', email: 'b@b.com' },
    to: [],
    date: '2024-01-02',
    seen: true,
    flagged: true,
    hasAttachment: true,
    snippet: '',
    answered: false,
    forwarded: false,
    deleted: false,
    priority: 3,
    mailType: [],
  },
]

const defaultProps = {
  items,
  total: 2,
  page: 1,
  totalPages: 1,
  isLoading: false,
}

beforeEach(() => {
  jest.clearAllMocks()
  mockUseIsMobile.mockReturnValue(false)
  mockUseParams.mockReturnValue({ folder: 'INBOX' })
  mockUseTranslations.mockReturnValue((key: string) => key)
  mockNameSelector.mockReturnValue('INBOX')
  mockUseOpenMailFromList.mockReturnValue({
    openMail: jest.fn(),
    unavailable: false,
    dismissUnavailable: jest.fn(),
  })
})

// ── Tests ──────────────────────────────────────────────────────────────────
describe('MessagesList', () => {
  it('renders skeleton when loading', async () => {
    render(<MessagesList {...defaultProps} isLoading />)
    expect(screen.getByTestId('skeleton')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('loading.string')
    )
    expect(
      screen.getByTestId('skeleton').closest('[aria-busy]')
    ).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('status').closest('[aria-busy]')).toBeNull()
  })

  it('renders items when not loading', () => {
    render(<MessagesList {...defaultProps} />)
    expect(screen.getAllByTestId('list-item')).toHaveLength(2)
  })

  it('shows the loading overlay at once while refreshing', async () => {
    render(<MessagesList {...defaultProps} isRefreshing />)
    expect(await screen.findByText('loading.string')).toBeInTheDocument()
    expect(screen.getAllByTestId('list-item')).toHaveLength(2)
    // Screen readers may skip the content of a busy list.
    expect(screen.getByRole('list')).not.toHaveAttribute('aria-busy')
  })

  it('does not show the loading overlay when idle', () => {
    render(<MessagesList {...defaultProps} />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('is a named region', () => {
    render(<MessagesList {...defaultProps} />)
    expect(
      screen.getByRole('region', { name: 'list_region.string' })
    ).toContainElement(screen.getByRole('list'))
  })

  it('deletes with the Delete key, only with the right to', () => {
    const readOnly = {
      ...items[1],
      rights: { userCanViewFolder: 1, userCanReadMails: 1 } as const,
    }
    render(<MessagesList {...defaultProps} items={[items[0], readOnly]} />)
    const rows = screen.getAllByTestId('list-item')

    fireEvent.keyDown(rows[1], { key: 'Delete' })
    expect(mockDeleteMail).not.toHaveBeenCalled()
    fireEvent.keyDown(rows[0], { key: 'Delete' })
    expect(mockDeleteMail).toHaveBeenCalledWith('1', 'INBOX')
  })

  it('deletes the whole selection with the Delete key', () => {
    mockDeleteMail.mockClear()
    mockSelectedIds = ['1', '2']
    render(<MessagesList {...defaultProps} />)
    fireEvent.keyDown(screen.getAllByTestId('list-item')[0], { key: 'Delete' })
    mockSelectedIds = []
    expect(mockBatchDelete).toHaveBeenCalledWith(['1', '2'])
    expect(mockDeleteMail).not.toHaveBeenCalled()
  })

  it('renders empty state when no items', () => {
    render(<MessagesList {...defaultProps} items={[]} />)
    expect(screen.getByText('no_items.string')).toBeInTheDocument()
  })

  it('wraps items in Draggable on desktop', () => {
    render(<MessagesList {...defaultProps} />)
    expect(screen.getAllByTestId('draggable')).toHaveLength(2)
  })

  it('passes namespaced mail drag ids and data', () => {
    render(<MessagesList {...defaultProps} />)
    const rows = screen.getAllByTestId('draggable')
    expect(rows[0]).toHaveAttribute('data-id', 'mail:1')
    expect(rows[0]).toHaveAttribute('data-type', 'mail')
    expect(rows[1]).toHaveAttribute('data-id', 'mail:2')
  })

  it('does not wrap in Draggable on mobile', () => {
    mockUseIsMobile.mockReturnValue(true)
    render(<MessagesList {...defaultProps} />)
    expect(screen.queryByTestId('draggable')).not.toBeInTheDocument()
  })

  it('renders classic items when type is classic', () => {
    render(<MessagesList {...defaultProps} type="classic" />)
    expect(screen.getAllByTestId('list-item-classic')).toHaveLength(2)
  })

  it('does not render the offline banner — the folder layout owns it', () => {
    mockUseOpenMailFromList.mockReturnValue({
      openMail: jest.fn(),
      unavailable: true,
      dismissUnavailable: jest.fn(),
    })
    render(<MessagesList {...defaultProps} />)
    expect(screen.queryByTestId('offline-unavailable')).not.toBeInTheDocument()
  })

  it('judges a row on the rights sent with the mail first', () => {
    const readOnly = {
      ...items[0],
      id: '5',
      rights: { userCanViewFolder: 1, userCanReadMails: 1 } as const,
    }
    render(<MessagesList {...defaultProps} items={[readOnly]} />)
    const row = screen.getByTestId('list-item')

    expect(within(row).queryByText('delete')).not.toBeInTheDocument()
    expect(within(row).queryByText('archive')).not.toBeInTheDocument()
    expect(within(row).queryByText('spam')).not.toBeInTheDocument()
    expect(within(row).queryByText('read')).not.toBeInTheDocument()
    expect(within(row).queryByText('flag')).not.toBeInTheDocument()
    expect(screen.getByTestId('draggable')).toHaveAttribute(
      'data-sources',
      expect.stringContaining('"canMoveOut":false')
    )
  })

  describe('cross-folder search results', () => {
    const searchItems = [
      { ...items[0], id: '7', folder: 'INBOX/Projets' },
      { ...items[1], id: '8', folder: 'Junk' },
      { ...items[1], id: '9' },
    ]

    function rowOf(id: string) {
      return screen
        .getAllByTestId('list-item')
        .find((el) => el.getAttribute('data-id') === id) as HTMLElement
    }

    it("targets the result's own folder for row actions, not the route folder", () => {
      render(<MessagesList {...defaultProps} items={searchItems} />)
      const row = within(rowOf('7'))

      fireEvent.click(row.getByText('delete'))
      expect(mockDeleteMail).toHaveBeenCalledWith('7', 'INBOX/Projets')

      fireEvent.click(row.getByText('archive'))
      expect(mockArchiveMail).toHaveBeenCalledWith(
        '7',
        undefined,
        'INBOX/Projets'
      )

      fireEvent.click(row.getByText('spam'))
      expect(mockMarkSpam).toHaveBeenCalledWith('7', 'INBOX/Projets')

      fireEvent.click(row.getByText('read'))
      expect(mockToggleRead).toHaveBeenCalledWith('7', false, 'INBOX/Projets')

      fireEvent.click(row.getByText('flag'))
      expect(mockToggleFlag).toHaveBeenCalledWith('7', false, 'INBOX/Projets')
    })

    it('offers "not spam" for a result living in the Junk folder', () => {
      render(<MessagesList {...defaultProps} items={searchItems} />)
      const row = within(rowOf('8'))

      expect(row.queryByText('spam')).not.toBeInTheDocument()
      fireEvent.click(row.getByText('ham'))
      expect(mockMarkHam).toHaveBeenCalledWith('8', 'Junk')
    })

    it('keeps the route folder for mails without their own folder', () => {
      render(<MessagesList {...defaultProps} items={searchItems} />)
      fireEvent.click(within(rowOf('9')).getByText('delete'))
      expect(mockDeleteMail).toHaveBeenCalledWith('9', 'INBOX')
    })

    it("drags each result from its own folder and carries every row's source", () => {
      render(<MessagesList {...defaultProps} items={searchItems} />)
      const rows = screen.getAllByTestId('draggable')
      expect(rows[0]).toHaveAttribute('data-folder', 'INBOX/Projets')
      expect(rows[1]).toHaveAttribute('data-folder', 'Junk')
      expect(rows[2]).toHaveAttribute('data-folder', 'INBOX')

      const sources = JSON.parse(rows[0].getAttribute('data-sources') ?? '{}')
      expect(sources['7']).toMatchObject({
        folder: 'INBOX/Projets',
        folderType: 'NORMAL',
        canMoveOut: true,
      })
      expect(sources['8']).toMatchObject({ folder: 'Junk', folderType: 'JUNK' })
      expect(sources['9']).toMatchObject({
        folder: 'INBOX',
        folderType: 'INBOX',
      })
    })
  })
})
