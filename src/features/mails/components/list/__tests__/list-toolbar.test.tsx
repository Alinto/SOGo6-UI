import '@testing-library/jest-dom'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import {
  FULL_FOLDER_PERMISSIONS,
  NO_FOLDER_PERMISSIONS,
  type FolderPermissions,
} from '../../../utils/folder-permissions'
import ListToolbar from '../list-toolbar'

const mockGetPermissionsForIds = jest.fn(
  (_ids: string[]): FolderPermissions => FULL_FOLDER_PERMISSIONS
)
const mockBatchDelete = jest.fn().mockResolvedValue(undefined)
const mockBatchMarkRead = jest.fn().mockResolvedValue(undefined)
const mockBatchMarkUnread = jest.fn().mockResolvedValue(undefined)
const mockBatchToggleSpam = jest.fn().mockResolvedValue(undefined)
const mockBatchMove = jest.fn().mockResolvedValue(undefined)
const mockBatchCopy = jest.fn().mockResolvedValue(undefined)
const mockBatchApplyLabels = jest.fn().mockResolvedValue(undefined)
const mockBatchRemoveLabels = jest.fn().mockResolvedValue(undefined)
const mockBatchPhishing = jest.fn().mockResolvedValue(undefined)
const mockBatchIllegal = jest.fn().mockResolvedValue(undefined)
const mockBatchMarkImportant = jest.fn().mockResolvedValue(undefined)
const mockBatchRemoveImportant = jest.fn().mockResolvedValue(undefined)
const mockRefresh = jest.fn()
const mockUseMailBatchActions = jest.fn(() => ({
  batchDelete: mockBatchDelete,
  batchMarkRead: mockBatchMarkRead,
  batchMarkUnread: mockBatchMarkUnread,
  batchToggleSpam: mockBatchToggleSpam,
  batchMove: mockBatchMove,
  batchCopy: mockBatchCopy,
  batchApplyLabels: mockBatchApplyLabels,
  batchRemoveLabels: mockBatchRemoveLabels,
  batchPhishing: mockBatchPhishing,
  batchIllegal: mockBatchIllegal,
  batchMarkImportant: mockBatchMarkImportant,
  batchRemoveImportant: mockBatchRemoveImportant,
  getPermissionsForIds: mockGetPermissionsForIds,
  isJunk: false,
  isLoading: false,
}))

jest.mock('@/features/mails/hooks/use-mail-batch-actions', () => ({
  useMailBatchActions: () => mockUseMailBatchActions(),
}))

const mockUseCurrentFolder = jest.fn(
  (..._args: unknown[]): { folderType?: string } => ({ folderType: undefined })
)
jest.mock('@/features/mails/hooks/use-current-folder', () => ({
  useCurrentFolder: (...args: unknown[]) => mockUseCurrentFolder(...args),
}))

jest.mock('@/features/mails/hooks/use-folder-messages', () => ({
  useFolderMessages: jest.fn(() => ({
    clientLabels: [],
    data: {
      mails: [
        { id: '1', subject: 'Test', seen: false, flagged: false },
        { id: '2', subject: 'Test 2', seen: true, flagged: true },
      ],
      total: 2,
      page: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
    isLoading: false,
    isRefreshing: false,
    refresh: mockRefresh,
    currentPage: 1,
    params: {},
  })),
}))

const mockDownloadSelectedMails = jest.fn()

jest.mock('@/features/jobs', () => ({
  downloadBlobAsFile: jest.fn(),
  filenameFromContentDisposition: (_header: string | null, fallback: string) =>
    fallback,
}))

jest.mock('@/features/mails/store/mails-api', () => ({
  useDownloadSelectedMailsMutation: () => [
    mockDownloadSelectedMails,
    { isLoading: false },
  ],
  useGetFolderMessagesQuery: jest.fn(() => ({
    data: {
      mails: [
        { id: '1', subject: 'Test' },
        { id: '2', subject: 'Test 2' },
      ],
      total: 2,
      page: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
    isLoading: false,
  })),
}))

// The breadcrumb has its own tests; here it only shows the folder title.
jest.mock('@/features/mails/components/list/list-breadcrumb', () => ({
  __esModule: true,
  default: ({
    fallbackTitle,
    suffix,
  }: {
    fallbackTitle: string
    suffix?: React.ReactNode
  }) => (
    <span>
      {fallbackTitle}
      {suffix}
    </span>
  ),
}))

let mockFolderPathOverride: string | null = null
jest.mock('@/features/offline/offline-nav-context', () => ({
  useOfflineNav: () => ({ folderPathOverride: mockFolderPathOverride }),
}))

jest.mock('next/navigation', () => ({
  useParams: jest.fn(() => ({ folder: 'INBOX', account: '0' })),
  useSearchParams: jest.fn(() => new URLSearchParams()),
}))

const mockDispatch = jest.fn()

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: jest.fn(() => mockDispatch),
  useAppSelector: jest.fn((fn: any) =>
    fn({
      mailLayout: { selectedMailIds: [] },
      mailNavigation: { skipFolderFetch: false },
    })
  ),
}))

jest.mock('@/hooks/use-mobile', () => ({
  useIsMobile: jest.fn(() => false),
}))

jest.mock('@/components/ui/checkbox', () => ({
  Checkbox: ({ checked, onCheckedChange, ...props }: any) => (
    <input
      data-testid="checkbox"
      type="checkbox"
      checked={checked === true}
      aria-label={props['aria-label']}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
    />
  ),
}))

jest.mock('@/features/mails/components/mail/mail-action-bar', () => ({
  __esModule: true,
  default: ({ actions, onAction, children }: any) => (
    <div data-testid="mail-actions-bar">
      {actions.map((action: any, idx: number) => (
        <button
          key={action.id ?? idx}
          data-testid={`mock-bulk-action-${action.id}`}
          disabled={action.disabled}
          onClick={() => onAction?.(idx, action)}
        >
          {action.title}
        </button>
      ))}
      {children}
    </div>
  ),
}))

jest.mock(
  '@/features/mails/components/mail/mail-bulk-label-picker-dialog',
  () => ({
    __esModule: true,
    default: ({ open, onApplyLabels, onRemoveLabels }: any) =>
      open ? (
        <>
          <button
            data-testid="mock-bulk-label-apply"
            onClick={() => void onApplyLabels(['Work'])}
          >
            bulk-label-dialog
          </button>
          <button
            data-testid="mock-bulk-label-remove"
            onClick={() => void onRemoveLabels(['Work'])}
          >
            bulk-label-dialog-remove
          </button>
        </>
      ) : null,
  })
)

jest.mock('@/features/mails/components/mail/mail-move-dialog', () => ({
  __esModule: true,
  default: ({ open, mode }: any) =>
    open ? <div data-testid={`mock-bulk-move-dialog-${mode}`} /> : null,
}))

jest.mock('@/features/mails/components/mail/mail-move-copy-menu', () => ({
  __esModule: true,
  default: ({ onSelectDestination }: any) => (
    <div data-testid="mail-move-copy-menu">
      <button
        data-testid="mock-bulk-move-archive"
        onClick={() => onSelectDestination('move', 'Archive')}
      >
        move-archive
      </button>
      <button
        data-testid="mock-bulk-copy-archive"
        onClick={() => onSelectDestination('copy', 'Archive')}
      >
        copy-archive
      </button>
    </div>
  ),
}))

jest.mock(
  '@/features/mails/components/mail/mail-bulk-more-actions-menu',
  () => ({
    __esModule: true,
    default: ({
      onPhishing,
      onIllegal,
      onDownload,
      onMarkImportant,
      onRemoveImportant,
      showMarkImportant,
      showRemoveImportant,
      disabled,
    }: any) => (
      <div data-testid="mail-bulk-more-actions-menu">
        {showMarkImportant && (
          <button
            data-testid="mock-bulk-mark-important"
            disabled={disabled}
            onClick={onMarkImportant}
          >
            mark-important
          </button>
        )}
        {showRemoveImportant && (
          <button
            data-testid="mock-bulk-remove-important"
            disabled={disabled}
            onClick={onRemoveImportant}
          >
            remove-important
          </button>
        )}
        <button
          data-testid="mock-bulk-phishing"
          disabled={disabled}
          onClick={onPhishing}
        >
          phishing
        </button>
        <button
          data-testid="mock-bulk-illegal"
          disabled={disabled}
          onClick={onIllegal}
        >
          illegal
        </button>
        <button
          data-testid="mock-bulk-download"
          disabled={disabled}
          onClick={onDownload}
        >
          download
        </button>
      </div>
    ),
  })
)

jest.mock('../list-filter', () => ({
  __esModule: true,
  default: ({
    showFilters = true,
    layoutToggleClassName,
  }: {
    showFilters?: boolean
    layoutToggleClassName?: string
  }) => (
    <div
      data-testid="list-filter"
      data-show-filters={String(showFilters)}
      data-layout-toggle-class={layoutToggleClassName}
    />
  ),
}))

const mockUseFastAccess = jest.fn<{ isOpen: boolean } | null, []>(() => null)
jest.mock('@/features/mails/components/sidebars/fast-access/context', () => ({
  useFastAccess: () => mockUseFastAccess(),
}))

jest.mock('../list-label-filter', () => ({
  __esModule: true,
  default: ({ compact }: { compact?: boolean }) => (
    <div data-testid="list-label-filter" data-compact={String(!!compact)} />
  ),
}))

jest.mock('../list-filter-dropdown', () => ({
  __esModule: true,
  default: ({ className }: { className?: string }) => (
    <div data-testid="list-filter-dropdown" className={className} />
  ),
}))

jest.mock('../list-display-menu', () => ({
  __esModule: true,
  default: ({ labelClassName }: { labelClassName?: string }) => (
    <div data-testid="list-display-menu" data-label-class={labelClassName} />
  ),
}))

jest.mock('@/features/mails/hooks/use-restore-mail-layout-preferences', () => ({
  useRestoreMailLayoutPreferences: jest.fn(),
}))

jest.mock('@/features/mails/hooks/use-mail-list-status-filter', () => ({
  useMailListStatusFilter: () => ({ value: 'all', setValue: jest.fn() }),
}))

jest.mock('../list-refresh', () => ({
  __esModule: true,
  default: ({ onRefresh }: { onRefresh: () => void }) => (
    <button data-testid="list-refresh" onClick={onRefresh} />
  ),
}))

jest.mock('../list-pagination', () => ({
  __esModule: true,
  default: ({ pageMenuClassName }: { pageMenuClassName?: string }) => (
    <div
      data-testid="list-pagination"
      data-page-menu-class={pageMenuClassName}
    />
  ),
}))

jest.mock('@/features/mails/components/mail/mail-detail-navigation', () => ({
  __esModule: true,
  default: () => <div data-testid="mail-detail-navigation" />,
}))

jest.mock('@/features/mails/hooks/use-list-toolbar-mode', () => ({
  useListToolbarMode: jest.fn(() => 'list'),
}))

const mockUseAppSelector = jest.fn((fn: (s: any) => any) =>
  fn({
    mailLayout: { selectedMailIds: [] },
    mailNavigation: { skipFolderFetch: false },
  })
)

describe('ListToolbar', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockBatchDelete.mockResolvedValue(undefined)
    mockBatchMarkRead.mockResolvedValue(undefined)
    mockBatchMarkUnread.mockResolvedValue(undefined)
    mockBatchToggleSpam.mockResolvedValue(undefined)
    mockBatchMove.mockResolvedValue(undefined)
    mockBatchCopy.mockResolvedValue(undefined)
    mockBatchApplyLabels.mockResolvedValue(undefined)
    mockBatchRemoveLabels.mockResolvedValue(undefined)
    mockBatchPhishing.mockResolvedValue(undefined)
    mockBatchIllegal.mockResolvedValue(undefined)
    mockBatchMarkImportant.mockResolvedValue(undefined)
    mockBatchRemoveImportant.mockResolvedValue(undefined)
    mockUseMailBatchActions.mockReturnValue({
      batchDelete: mockBatchDelete,
      batchMarkRead: mockBatchMarkRead,
      batchMarkUnread: mockBatchMarkUnread,
      batchToggleSpam: mockBatchToggleSpam,
      batchMove: mockBatchMove,
      batchCopy: mockBatchCopy,
      batchApplyLabels: mockBatchApplyLabels,
      batchRemoveLabels: mockBatchRemoveLabels,
      batchPhishing: mockBatchPhishing,
      batchIllegal: mockBatchIllegal,
      batchMarkImportant: mockBatchMarkImportant,
      batchRemoveImportant: mockBatchRemoveImportant,
      getPermissionsForIds: mockGetPermissionsForIds,
      isJunk: false,
      isLoading: false,
    })
    mockGetPermissionsForIds.mockReturnValue(FULL_FOLDER_PERMISSIONS)
    const { useAppSelector } = require('@/lib/redux/hooks')
    useAppSelector.mockImplementation(mockUseAppSelector)
  })

  describe('basic rendering', () => {
    it('renders folder title and message count when no selection', () => {
      render(<ListToolbar />)
      expect(screen.getByText('folders.inbox.string')).toBeInTheDocument()
      expect(screen.getByText('messages_number.string')).toBeInTheDocument()
    })

    it('shows the folder opened offline instead of the URL folder', () => {
      mockFolderPathOverride = 'Sent'
      try {
        render(<ListToolbar />)
        expect(screen.getByText('folders.sent.string')).toBeInTheDocument()
        expect(
          screen.queryByText('folders.inbox.string')
        ).not.toBeInTheDocument()
      } finally {
        mockFolderPathOverride = null
      }
    })

    it('hides the message count when the server total is unknown', () => {
      const {
        useFolderMessages,
      } = require('@/features/mails/hooks/use-folder-messages')
      const original = useFolderMessages.getMockImplementation()
      useFolderMessages.mockImplementation(() => ({
        ...original(),
        data: undefined,
      }))
      try {
        render(<ListToolbar />)
        expect(
          screen.queryByText('messages_number.string')
        ).not.toBeInTheDocument()
      } finally {
        useFolderMessages.mockImplementation(original)
      }
    })

    it('renders ListFilter when not mobile', () => {
      render(<ListToolbar />)
      expect(screen.getByTestId('list-filter')).toBeInTheDocument()
    })

    it('refreshes the list on refresh click', () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('list-refresh'))
      expect(mockRefresh).toHaveBeenCalledTimes(1)
    })

    it('renders the display menu (sort, density) when not mobile', () => {
      render(<ListToolbar />)
      expect(screen.getByTestId('list-display-menu')).toBeInTheDocument()
    })

    it('renders ListPagination', () => {
      render(<ListToolbar />)
      expect(screen.getByTestId('list-pagination')).toBeInTheDocument()
    })

    it('renders ListPagination when a client-side URL filter is active', () => {
      const { useSearchParams } = require('next/navigation')
      useSearchParams.mockReturnValue(new URLSearchParams('filter=unread'))
      render(<ListToolbar />)
      expect(screen.getByTestId('list-pagination')).toBeInTheDocument()
    })

    it('renders checkbox', () => {
      render(<ListToolbar />)
      expect(screen.getByTestId('checkbox')).toHaveAttribute(
        'aria-label',
        'actions.select_all.string'
      )
    })
  })

  describe('two-line layout', () => {
    // The toolbar width is measured in JS (clientWidth: 0 in jsdom = narrow).
    const renderAt = (width: number) => {
      jest
        .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
        .mockReturnValue(width)
      return render(<ListToolbar />)
    }
    const renderWide = () => renderAt(1300)

    afterEach(() => {
      jest.restoreAllMocks()
      mockUseFastAccess.mockReturnValue(null)
    })

    // Children of the toolbar row, in DOM (= keyboard) order.
    const rowOrder = () => {
      const row = screen.getByTestId('list-toolbar-controls').parentElement!
      const checkbox = screen.getByTestId('checkbox')
      return Array.from(row.children).map((child) =>
        child.contains(checkbox) ? 'left' : child.getAttribute('data-testid')
      )
    }

    it('puts the breadcrumb first, on its own line, when the toolbar is narrow', () => {
      const { container } = render(<ListToolbar />)
      expect(container.firstChild).toHaveClass('@container/list-toolbar')
      expect(rowOrder()).toEqual([
        'list-toolbar-breadcrumb',
        'left',
        'list-toolbar-controls',
      ])
      expect(screen.getByTestId('list-toolbar-breadcrumb')).toHaveClass(
        'basis-full'
      )
    })

    it('puts the breadcrumb between the checkbox and the controls when wide', () => {
      renderWide()
      expect(rowOrder()).toEqual([
        'left',
        'list-toolbar-breadcrumb',
        'list-toolbar-controls',
      ])
      expect(screen.getByTestId('list-toolbar-breadcrumb')).toHaveClass(
        'grow',
        'basis-0'
      )
      expect(screen.getByTestId('list-toolbar-controls')).toHaveClass(
        'shrink-0'
      )
    })

    it('keeps one line with the compact filters at a medium width', () => {
      renderAt(700)
      expect(rowOrder()).toEqual([
        'left',
        'list-toolbar-breadcrumb',
        'list-toolbar-controls',
      ])
      expect(screen.getByTestId('list-filter-dropdown')).toBeInTheDocument()
      expect(screen.getByTestId('list-filter')).toHaveAttribute(
        'data-show-filters',
        'false'
      )
    })

    it('shows compact filters on two lines', () => {
      render(<ListToolbar />)
      expect(screen.getByTestId('list-filter-dropdown')).toBeInTheDocument()
      expect(screen.getByTestId('list-label-filter')).toHaveAttribute(
        'data-compact',
        'true'
      )
      // Only its layout toggle remains visible.
      expect(screen.getByTestId('list-filter')).toHaveAttribute(
        'data-show-filters',
        'false'
      )
    })

    it('shows the filter toggle buttons on one line', () => {
      renderWide()
      expect(
        screen.queryByTestId('list-filter-dropdown')
      ).not.toBeInTheDocument()
      // The label filter sits in ListFilter, next to the toggle buttons.
      expect(screen.queryByTestId('list-label-filter')).not.toBeInTheDocument()
      expect(screen.getByTestId('list-filter')).toHaveAttribute(
        'data-show-filters',
        'true'
      )
    })

    it('hides the layout toggle when narrow only if the right panel is open', () => {
      const { unmount } = render(<ListToolbar />)
      expect(screen.getByTestId('list-filter')).not.toHaveAttribute(
        'data-layout-toggle-class'
      )
      unmount()

      mockUseFastAccess.mockReturnValue({ isOpen: true })
      render(<ListToolbar />)
      expect(screen.getByTestId('list-filter')).toHaveAttribute(
        'data-layout-toggle-class',
        '@max-[460px]/list-toolbar:hidden'
      )
    })

    it('only shows the compact filters on mobile', () => {
      const { useIsMobile } = require('@/hooks/use-mobile')
      useIsMobile.mockReturnValue(true)
      render(<ListToolbar />)
      expect(screen.getByTestId('list-filter-dropdown')).toBeInTheDocument()
      expect(screen.queryByTestId('list-filter')).not.toBeInTheDocument()
      useIsMobile.mockReturnValue(false)
    })

    it('shows the actions bar instead of the breadcrumb when items are selected', () => {
      const { useAppSelector } = require('@/lib/redux/hooks')
      useAppSelector.mockImplementation((fn: (s: any) => any) =>
        fn({
          mailLayout: { selectedMailIds: ['1'] },
          mailNavigation: { skipFolderFetch: false },
        })
      )
      render(<ListToolbar />)
      expect(
        screen.queryByTestId('list-toolbar-breadcrumb')
      ).not.toBeInTheDocument()
      expect(screen.getByTestId('mail-actions-bar')).toBeInTheDocument()
      // The controls may wrap below the actions bar.
      const controls = screen.getByTestId('list-toolbar-controls')
      expect(controls).toHaveClass('shrink-0', 'flex-wrap')
      expect(controls).not.toHaveClass('basis-0')
    })

    it('never wraps the controls onto a third line when narrow', () => {
      render(<ListToolbar />)
      const controls = screen.getByTestId('list-toolbar-controls')
      // Zero flex-basis: never pushed below the checkbox, takes what is left.
      expect(controls).toHaveClass(
        'grow',
        'basis-0',
        'flex-nowrap',
        'overflow-x-auto'
      )
    })

    it('makes the display menu and pagination more compact as the toolbar narrows', () => {
      render(<ListToolbar />)
      expect(screen.getByTestId('list-display-menu')).toHaveAttribute(
        'data-label-class',
        '@max-[1039px]/list-toolbar:hidden'
      )
      expect(screen.getByTestId('list-pagination')).toHaveAttribute(
        'data-page-menu-class',
        '@max-[500px]/list-toolbar:hidden'
      )
    })
  })

  describe('configuration', () => {
    it('shows MailActionsBar when items selected', () => {
      const { useAppSelector } = require('@/lib/redux/hooks')
      useAppSelector.mockImplementation((fn: (s: any) => any) =>
        fn({
          mailLayout: { selectedMailIds: ['1'] },
          mailNavigation: { skipFolderFetch: false },
        })
      )
      render(<ListToolbar />)
      expect(screen.getByTestId('mail-actions-bar')).toBeInTheDocument()
    })

    it('handles array folder param', () => {
      const { useParams } = require('next/navigation')
      useParams.mockReturnValue({ folder: ['Archive', 'Old'] })
      render(<ListToolbar />)
      expect(screen.getByText('Old')).toBeInTheDocument()
    })

    it('shows subfolder name for encoded nested paths', () => {
      const { useParams } = require('next/navigation')
      useParams.mockReturnValue({ folder: 'INBOX%2Fnewsub', account: '0' })
      render(<ListToolbar />)
      expect(screen.getByText('newsub')).toBeInTheDocument()
    })

    it('translates a special folder by its IMAP type, whatever its name', () => {
      const { useParams } = require('next/navigation')
      useParams.mockReturnValue({ folder: 'Sent Items', account: '0' })
      mockUseCurrentFolder.mockReturnValue({ folderType: 'SENT' })
      try {
        render(<ListToolbar />)
        expect(screen.getByText('folders.sent.string')).toBeInTheDocument()
        expect(screen.queryByText('Sent Items')).not.toBeInTheDocument()
      } finally {
        mockUseCurrentFolder.mockReturnValue({ folderType: undefined })
      }
    })

    it('shows the advanced-search label as the title on the advanced-search pseudo-folder', () => {
      const { useParams } = require('next/navigation')
      useParams.mockReturnValue({ folder: 'advanced-search', account: '0' })
      render(<ListToolbar />)
      expect(screen.getByText('search.advanced.string')).toBeInTheDocument()
    })
  })

  describe('custom styling', () => {
    it('has border-b and flex layout', () => {
      const { container } = render(<ListToolbar />)
      const root = container.firstChild as HTMLElement
      expect(root).toHaveClass('border-b', 'flex')
    })
  })

  describe('mail detail view', () => {
    it('shows mail navigation instead of list controls on mobile', () => {
      const {
        useListToolbarMode,
      } = require('@/features/mails/hooks/use-list-toolbar-mode')
      useListToolbarMode.mockReturnValue('detail-navigation')

      render(<ListToolbar />)

      expect(screen.getByTestId('mail-detail-navigation')).toBeInTheDocument()
      expect(screen.queryByTestId('list-pagination')).not.toBeInTheDocument()
      expect(
        screen.queryByTestId('list-filter-dropdown')
      ).not.toBeInTheDocument()
      expect(screen.queryByTestId('checkbox')).not.toBeInTheDocument()
    })

    it('renders nothing on desktop full-screen mail detail', () => {
      const {
        useListToolbarMode,
      } = require('@/features/mails/hooks/use-list-toolbar-mode')
      useListToolbarMode.mockReturnValue('hidden')

      const { container } = render(<ListToolbar />)

      expect(container).toBeEmptyDOMElement()
    })
  })

  describe('bulk actions', () => {
    beforeEach(() => {
      const {
        useListToolbarMode,
      } = require('@/features/mails/hooks/use-list-toolbar-mode')
      useListToolbarMode.mockReturnValue('list')
      const { useAppSelector } = require('@/lib/redux/hooks')
      useAppSelector.mockImplementation((fn: any) =>
        fn({
          mailLayout: { selectedMailIds: ['1', '2'] },
          mailNavigation: { skipFolderFetch: false },
        })
      )
      const { useSearchParams } = require('next/navigation')
      useSearchParams.mockReturnValue(new URLSearchParams())
    })

    it('calls batchDelete with the selected ids and clears the selection', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-action-bulk-delete'))
      await waitFor(() =>
        expect(mockBatchDelete).toHaveBeenCalledWith(['1', '2'])
      )
      expect(mockDispatch).toHaveBeenCalled()
    })

    it('only marks unseen selected mails as read', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-action-bulk-mark-read'))
      await waitFor(() => expect(mockBatchMarkRead).toHaveBeenCalledWith(['1']))
    })

    it('only marks seen selected mails as unread', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-action-bulk-mark-unread'))
      await waitFor(() =>
        expect(mockBatchMarkUnread).toHaveBeenCalledWith(['2'])
      )
    })

    it('disables mark-as-read when only read mails are selected', () => {
      const { useAppSelector } = require('@/lib/redux/hooks')
      useAppSelector.mockImplementation((fn: any) =>
        fn({
          mailLayout: { selectedMailIds: ['2'] },
          mailNavigation: { skipFolderFetch: false },
        })
      )
      render(<ListToolbar />)
      expect(
        screen.getByTestId('mock-bulk-action-bulk-mark-read')
      ).toBeDisabled()
      expect(
        screen.getByTestId('mock-bulk-action-bulk-mark-unread')
      ).not.toBeDisabled()
    })

    it('disables mark-as-unread when only unread mails are selected', () => {
      const { useAppSelector } = require('@/lib/redux/hooks')
      useAppSelector.mockImplementation((fn: any) =>
        fn({
          mailLayout: { selectedMailIds: ['1'] },
          mailNavigation: { skipFolderFetch: false },
        })
      )
      render(<ListToolbar />)
      expect(
        screen.getByTestId('mock-bulk-action-bulk-mark-read')
      ).not.toBeDisabled()
      expect(
        screen.getByTestId('mock-bulk-action-bulk-mark-unread')
      ).toBeDisabled()
    })

    it('calls batchToggleSpam with the selection, regardless of folder', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-action-bulk-spam'))
      await waitFor(() =>
        expect(mockBatchToggleSpam).toHaveBeenCalledWith(['1', '2'])
      )
    })

    it('shows the "not spam" label when in a junk folder', () => {
      mockUseMailBatchActions.mockReturnValue({
        batchDelete: mockBatchDelete,
        batchMarkRead: mockBatchMarkRead,
        batchMarkUnread: mockBatchMarkUnread,
        batchToggleSpam: mockBatchToggleSpam,
        batchMove: mockBatchMove,
        batchCopy: mockBatchCopy,
        batchApplyLabels: mockBatchApplyLabels,
        batchRemoveLabels: mockBatchRemoveLabels,
        batchPhishing: mockBatchPhishing,
        batchIllegal: mockBatchIllegal,
        batchMarkImportant: mockBatchMarkImportant,
        batchRemoveImportant: mockBatchRemoveImportant,
        getPermissionsForIds: mockGetPermissionsForIds,
        isJunk: true,
        isLoading: false,
      })
      render(<ListToolbar />)
      expect(
        screen.getByTestId('mock-bulk-action-bulk-spam')
      ).toHaveTextContent('report_not_spam.string')
    })

    it('opens the bulk label dialog without clearing the selection first', () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-action-bulk-label'))
      expect(screen.getByTestId('mock-bulk-label-apply')).toBeInTheDocument()
      expect(mockDispatch).not.toHaveBeenCalled()
    })

    it('applies bulk labels through the picker dialog', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-action-bulk-label'))
      fireEvent.click(screen.getByTestId('mock-bulk-label-apply'))
      await waitFor(() =>
        expect(mockBatchApplyLabels).toHaveBeenCalledWith(['1', '2'], ['Work'])
      )
    })

    it('removes bulk labels through the picker dialog', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-action-bulk-label'))
      fireEvent.click(screen.getByTestId('mock-bulk-label-remove'))
      await waitFor(() =>
        expect(mockBatchRemoveLabels).toHaveBeenCalledWith(['1', '2'], ['Work'])
      )
    })

    it('moves selected mails to the chosen destination', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-move-archive'))
      await waitFor(() =>
        expect(mockBatchMove).toHaveBeenCalledWith(['1', '2'], 'Archive')
      )
    })

    it('copies selected mails to the chosen destination', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-copy-archive'))
      await waitFor(() =>
        expect(mockBatchCopy).toHaveBeenCalledWith(['1', '2'], 'Archive')
      )
    })

    it('only marks non-important selected mails as important', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-mark-important'))
      await waitFor(() =>
        expect(mockBatchMarkImportant).toHaveBeenCalledWith(['1'])
      )
      expect(mockDispatch).toHaveBeenCalled()
    })

    it('only removes important flag from important selected mails', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-remove-important'))
      await waitFor(() =>
        expect(mockBatchRemoveImportant).toHaveBeenCalledWith(['2'])
      )
      expect(mockDispatch).toHaveBeenCalled()
    })

    it('hides mark-important when only important mails are selected', () => {
      const { useAppSelector } = require('@/lib/redux/hooks')
      useAppSelector.mockImplementation((fn: any) =>
        fn({
          mailLayout: { selectedMailIds: ['2'] },
          mailNavigation: { skipFolderFetch: false },
        })
      )
      render(<ListToolbar />)
      expect(
        screen.queryByTestId('mock-bulk-mark-important')
      ).not.toBeInTheDocument()
      expect(
        screen.getByTestId('mock-bulk-remove-important')
      ).toBeInTheDocument()
    })

    it('hides remove-important when only non-important mails are selected', () => {
      const { useAppSelector } = require('@/lib/redux/hooks')
      useAppSelector.mockImplementation((fn: any) =>
        fn({
          mailLayout: { selectedMailIds: ['1'] },
          mailNavigation: { skipFolderFetch: false },
        })
      )
      render(<ListToolbar />)
      expect(screen.getByTestId('mock-bulk-mark-important')).toBeInTheDocument()
      expect(
        screen.queryByTestId('mock-bulk-remove-important')
      ).not.toBeInTheDocument()
    })

    it('reports phishing through the more-actions menu and clears the selection', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-phishing'))
      await waitFor(() =>
        expect(mockBatchPhishing).toHaveBeenCalledWith(['1', '2'])
      )
      expect(mockDispatch).toHaveBeenCalled()
    })

    it('reports illegal content through the more-actions menu and clears the selection', async () => {
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-illegal'))
      await waitFor(() =>
        expect(mockBatchIllegal).toHaveBeenCalledWith(['1', '2'])
      )
      expect(mockDispatch).toHaveBeenCalled()
    })

    it('disables every write action when the rights forbid them', () => {
      mockGetPermissionsForIds.mockReturnValue(NO_FOLDER_PERMISSIONS)
      render(<ListToolbar />)
      for (const id of [
        'bulk-mark-read',
        'bulk-mark-unread',
        'bulk-delete',
        'bulk-spam',
        'bulk-label',
      ]) {
        expect(screen.getByTestId(`mock-bulk-action-${id}`)).toBeDisabled()
      }
      expect(
        screen.queryByTestId('mock-bulk-mark-important')
      ).not.toBeInTheDocument()
      expect(
        screen.queryByTestId('mock-bulk-remove-important')
      ).not.toBeInTheDocument()
    })

    it('only disables delete when the erase right is missing', () => {
      mockGetPermissionsForIds.mockReturnValue({
        ...FULL_FOLDER_PERMISSIONS,
        canDelete: false,
      })
      render(<ListToolbar />)
      expect(screen.getByTestId('mock-bulk-action-bulk-delete')).toBeDisabled()
      expect(
        screen.getByTestId('mock-bulk-action-bulk-mark-unread')
      ).not.toBeDisabled()
    })

    it('downloads the selection as a zip and clears it on success', async () => {
      mockDownloadSelectedMails.mockReturnValue({
        unwrap: () =>
          Promise.resolve({
            blob: new Blob(['zip']),
            contentDisposition: null,
          }),
      })
      const { useParams } = require('next/navigation')
      useParams.mockReturnValue({ folder: 'INBOX', account: '0' })
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-download'))
      await waitFor(() =>
        expect(mockDownloadSelectedMails).toHaveBeenCalledWith({
          accountId: '0',
          folders: { INBOX: [1, 2] },
        })
      )
      expect(mockDispatch).toHaveBeenCalled()
    })

    it('keeps the selection when the zip download fails', async () => {
      mockDownloadSelectedMails.mockReturnValue({
        unwrap: () => Promise.reject(new Error('download failed')),
      })
      render(<ListToolbar />)
      fireEvent.click(screen.getByTestId('mock-bulk-download'))
      await waitFor(() => expect(mockDownloadSelectedMails).toHaveBeenCalled())
      expect(mockDispatch).not.toHaveBeenCalled()
    })
  })
})
