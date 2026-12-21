import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'

const mockUseGetAddressBooksQuery = jest.fn()
let mockPermissionsByBook: Record<string, unknown> = {}

jest.mock('@/lib/redux/hooks', () => ({
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector({ addressBooksUi: { rightsByBook: mockPermissionsByBook } }),
}))

jest.mock('../../../store/address-books-api', () => ({
  useGetAddressBooksQuery: () => mockUseGetAddressBooksQuery(),
}))

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))

jest.mock('@/hooks/use-is-other-owner', () => {
  const isOtherOwner = (owner?: string) =>
    Boolean(owner) && owner !== 'me@tutu.fr'
  return { useIsOtherOwner: () => isOtherOwner }
})

jest.mock('next/navigation', () => ({
  useParams: jest.fn(() => ({})),
}))

jest.mock('@/components/ui/sidebar', () => ({
  SidebarGroup: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="sidebar-group">{children}</div>
  ),
  SidebarGroupLabel: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="sidebar-group-label">{children}</div>
  ),
  SidebarGroupContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="sidebar-group-content">{children}</div>
  ),
  SidebarMenu: ({ children }: { children: React.ReactNode }) => (
    <ul>{children}</ul>
  ),
  SidebarMenuItem: ({ children }: { children: React.ReactNode }) => (
    <li>{children}</li>
  ),
  SidebarMenuButton: ({
    children,
    onClick,
    isActive,
  }: {
    children: React.ReactNode
    onClick?: () => void
    isActive?: boolean
  }) => (
    <button type="button" data-active={isActive} onClick={onClick}>
      {children}
    </button>
  ),
  useSidebar: jest.fn(),
}))

let mockRailHeight: number | null = null

jest.mock('@/hooks/use-element-height', () => ({
  useElementHeight: () => ({ ref: jest.fn(), height: mockRailHeight }),
}))

jest.mock('@/components/dnd/droppable', () => ({
  __esModule: true,
  default: ({ children, id }: { children: React.ReactNode; id: string }) => (
    <div data-testid={`droppable-${id}`}>{children}</div>
  ),
}))

jest.mock('../forms/add', () => ({
  __esModule: true,
  default: ({ type }: { type: string }) => (
    <div data-testid={`add-address-book-${type}`} />
  ),
}))

jest.mock('../forms/subscribe-shared', () => ({
  __esModule: true,
  default: () => <div data-testid="subscribe-shared-address-book" />,
}))

jest.mock('../create-contact-opener', () => ({
  __esModule: true,
  default: () => <div data-testid="create-contact-opener" />,
}))

jest.mock('../sidebar-item', () => ({
  __esModule: true,
  default: ({
    id,
    name,
    owner,
    isShared,
    sharingAction,
    canImport,
    canExport,
  }: {
    id: string
    name: string
    owner?: string
    isShared?: boolean
    sharingAction?: boolean
    canImport?: boolean
    canExport?: boolean
  }) => (
    <div
      data-testid={`sidebar-item-${id}`}
      data-owner={owner}
      data-shared={isShared}
      data-sharing-action={sharingAction}
      data-can-import={canImport}
      data-can-export={canExport}
    >
      {name}
    </div>
  ),
}))

jest.mock('../labels-filter', () => ({
  __esModule: true,
  default: () => <div data-testid="contact-labels-filter" />,
}))

jest.mock('../skeleton', () => ({
  __esModule: true,
  default: () => <div data-testid="sidebar-skeleton" />,
}))

import {
  RAIL_GAP,
  RAIL_ROW_HEIGHT,
} from '@/components/sidebar/fit-rail-sections'
import { useSidebar } from '@/components/ui/sidebar'
import { useParams } from 'next/navigation'
import Sidebar from '../sidebar'

describe('AddressBooks Sidebar', () => {
  beforeEach(() => {
    mockPermissionsByBook = {}
    mockRailHeight = null
    jest.clearAllMocks()
    jest.mocked(useSidebar).mockReturnValue({
      state: 'expanded',
    } as ReturnType<typeof useSidebar>)
  })

  describe('icon rail (collapsed sidebar)', () => {
    beforeEach(() => {
      jest.mocked(useSidebar).mockReturnValue({
        state: 'collapsed',
      } as ReturnType<typeof useSidebar>)
      mockUseGetAddressBooksQuery.mockReturnValue({
        data: {
          personals: [{ id: 'p1', name: 'Personal', default: true }],
          subscriptions: [
            { id: 's1', name: 'Subscribed' },
            { id: 'o1', name: 'Other', owner: 'other@tutu.fr' },
          ],
          globals: [
            { id: 'g1', name: 'Global' },
            { id: 'g2', name: 'LDAP' },
          ],
        },
        isFetching: false,
      })
    })

    it('shows the create button, all contacts and every global book', () => {
      render(<Sidebar />)

      expect(screen.getByTestId('create-contact-opener')).toBeInTheDocument()
      expect(screen.getByText('all_contacts.string')).toBeInTheDocument()
      expect(screen.getByTestId('sidebar-item-g1')).toBeInTheDocument()
      expect(screen.getByTestId('sidebar-item-g2')).toBeInTheDocument()
      expect(
        screen.queryByText('sidebar.rail_more_badge.string')
      ).not.toBeInTheDocument()
    })

    it('shows only the entries that fit, then a "+N" entry', () => {
      // Room for 2 rows: "All contacts" and the "+N" entry for both globals.
      mockRailHeight = 2 * RAIL_ROW_HEIGHT + RAIL_GAP

      render(<Sidebar />)

      expect(screen.getByText('all_contacts.string')).toBeInTheDocument()
      expect(screen.queryByTestId('sidebar-item-g1')).not.toBeInTheDocument()
      expect(screen.queryByTestId('sidebar-item-g2')).not.toBeInTheDocument()
      expect(
        screen.getByText('sidebar.rail_more_badge.string')
      ).toBeInTheDocument()
    })

    it('leaves out personal, shared and subscribed books and their actions', () => {
      render(<Sidebar />)

      expect(screen.queryByTestId('sidebar-item-p1')).not.toBeInTheDocument()
      expect(screen.queryByTestId('sidebar-item-s1')).not.toBeInTheDocument()
      expect(screen.queryByTestId('sidebar-item-o1')).not.toBeInTheDocument()
      expect(
        screen.queryByTestId('add-address-book-personals')
      ).not.toBeInTheDocument()
      expect(
        screen.queryByTestId('subscribe-shared-address-book')
      ).not.toBeInTheDocument()
      expect(
        screen.queryByTestId('sidebar-group-label')
      ).not.toBeInTheDocument()
    })

    it('hides the all contacts label so its icon stays centred', () => {
      render(<Sidebar />)

      expect(screen.getByText('all_contacts.string')).toHaveClass(
        'group-data-[collapsible=icon]:hidden'
      )
    })

    it('keeps every section on mobile', () => {
      jest.mocked(useSidebar).mockReturnValue({
        state: 'collapsed',
        isMobile: true,
      } as unknown as ReturnType<typeof useSidebar>)

      render(<Sidebar />)

      expect(screen.getByTestId('sidebar-item-p1')).toBeInTheDocument()
      expect(screen.getByTestId('sidebar-item-s1')).toBeInTheDocument()
      expect(screen.getByText('personals.string')).toBeInTheDocument()
    })
  })

  describe('basic rendering', () => {
    it('renders skeleton while fetching', () => {
      mockUseGetAddressBooksQuery.mockReturnValue({
        data: undefined,
        isFetching: true,
      })

      render(<Sidebar />)
      expect(screen.getByTestId('sidebar-skeleton')).toBeInTheDocument()
    })

    it('keeps the address books, and their dialogs, mounted while refetching', () => {
      mockUseGetAddressBooksQuery.mockReturnValue({
        data: {
          personals: [{ id: 'p1', name: 'Personal', default: true }],
          subscriptions: [],
          globals: [],
        },
        isFetching: true,
      })

      render(<Sidebar />)

      expect(screen.queryByTestId('sidebar-skeleton')).not.toBeInTheDocument()
      expect(screen.getByText('personals.string')).toBeInTheDocument()
    })

    it('renders address book groups when data is loaded', () => {
      mockUseGetAddressBooksQuery.mockReturnValue({
        data: {
          personals: [{ id: 'p1', name: 'Personal', default: true }],
          subscriptions: [{ id: 's1', name: 'Shared' }],
          globals: [{ id: 'g1', name: 'Global' }],
        },
        isFetching: false,
      })

      render(<Sidebar />)

      expect(screen.getByTestId('create-contact-opener')).toBeInTheDocument()
      expect(screen.getByText('personals.string')).toBeInTheDocument()
      expect(screen.getByText('subscriptions.string')).toBeInTheDocument()
      expect(screen.getByText('globals.string')).toBeInTheDocument()
      expect(screen.getByTestId('sidebar-item-p1')).toHaveTextContent(
        'Personal'
      )
      expect(screen.getByTestId('sidebar-item-s1')).toHaveTextContent('Shared')
      expect(screen.getByTestId('sidebar-item-g1')).toHaveTextContent('Global')
    })

    it('highlights all contacts when that route is active', () => {
      jest.mocked(useParams).mockReturnValue({ book_id: 'all' })
      mockUseGetAddressBooksQuery.mockReturnValue({
        data: {
          personals: [],
          subscriptions: [],
          globals: [],
        },
        isFetching: false,
      })

      render(<Sidebar />)

      expect(
        screen.getByText('all_contacts.string').closest('button')
      ).toHaveAttribute('data-active', 'true')
    })

    it('renders error state when query fails', () => {
      mockUseGetAddressBooksQuery.mockReturnValue({
        data: undefined,
        isFetching: false,
        isError: true,
      })

      render(<Sidebar />)
      expect(screen.getByText('load_error.list.string')).toBeInTheDocument()
    })
  })

  describe('shared address books (owner)', () => {
    const groupOf = (id: string) =>
      screen
        .getByTestId(`sidebar-item-${id}`)
        .closest('[data-testid="sidebar-group"]')
        ?.querySelector('[data-testid="sidebar-group-label"]')?.textContent

    beforeEach(() => {
      mockUseGetAddressBooksQuery.mockReturnValue({
        data: {
          personals: [
            { id: 'mine', name: 'Mine', owner: 'me@tutu.fr' },
            { id: 'theirs', name: 'Theirs', owner: 'other@tutu.fr' },
          ],
          subscriptions: [
            { id: 'sub', name: 'Sub', owner: 'me@tutu.fr' },
            { id: 'sub-theirs', name: 'Sub theirs', owner: 'other@tutu.fr' },
          ],
          globals: [],
        },
        isFetching: false,
      })
    })

    it('keeps books owned by the connected account in their section', () => {
      render(<Sidebar />)
      expect(groupOf('mine')).toBe('personals.string')
      expect(groupOf('sub')).toBe('subscriptions.string')
    })

    it('lists books owned by someone else under shared, with their owner', () => {
      render(<Sidebar />)
      expect(groupOf('theirs')).toBe('shared.string')
      expect(groupOf('sub-theirs')).toBe('shared.string')
      expect(screen.getByTestId('sidebar-item-theirs')).toHaveAttribute(
        'data-owner',
        'other@tutu.fr'
      )
    })

    it('marks shared books so they offer Unsubscribe', () => {
      render(<Sidebar />)
      expect(screen.getByTestId('sidebar-item-theirs')).toHaveAttribute(
        'data-shared',
        'true'
      )
      expect(screen.getByTestId('sidebar-item-mine')).not.toHaveAttribute(
        'data-shared'
      )
    })

    it('shows the subscribe button in the shared group', () => {
      render(<Sidebar />)
      expect(
        screen
          .getByTestId('subscribe-shared-address-book')
          .closest('[data-testid="sidebar-group"]')
          ?.querySelector('[data-testid="sidebar-group-label"]')?.textContent
      ).toBe('shared.string')
    })

    it('does not offer sharing on shared books', () => {
      render(<Sidebar />)
      expect(screen.getByTestId('sidebar-item-theirs')).toHaveAttribute(
        'data-sharing-action',
        'false'
      )
    })

    it('sorts shared books by owner email, then by name', () => {
      mockUseGetAddressBooksQuery.mockReturnValue({
        data: {
          personals: [
            { id: 'zoe-a', name: 'Alpha', owner: 'zoe@tutu.fr' },
            { id: 'bob-w', name: 'Work', owner: 'bob@tutu.fr' },
          ],
          subscriptions: [
            { id: 'bob-a', name: 'agenda', owner: 'Bob@tutu.fr' },
            { id: 'alice-z', name: 'Zeta', owner: 'alice@tutu.fr' },
          ],
          globals: [],
        },
        isFetching: false,
      })
      render(<Sidebar />)
      const sharedIds = screen
        .getAllByTestId(/^sidebar-item-/)
        .filter((item) => item.getAttribute('data-shared') === 'true')
        .map((item) => item.dataset.testid)
      expect(sharedIds).toEqual([
        'sidebar-item-alice-z',
        'sidebar-item-bob-a',
        'sidebar-item-bob-w',
        'sidebar-item-zoe-a',
      ])
    })
  })

  describe('integration', () => {
    it('renders personal books without drag-and-drop wrappers', () => {
      mockUseGetAddressBooksQuery.mockReturnValue({
        data: {
          personals: [{ id: 'p1', name: 'Personal', default: true }],
          subscriptions: [],
          globals: [],
        },
        isFetching: false,
      })

      render(<Sidebar />)
      expect(screen.getByTestId('sidebar-item-p1')).toBeInTheDocument()
      expect(screen.queryByTestId('droppable-p1')).not.toBeInTheDocument()
    })
  })

  describe('address book permissions', () => {
    const rights = (
      overrides: Partial<{
        can_view: boolean
        can_create_objects: boolean
        can_edit_objects: boolean
        can_erase_objects: boolean
      }>
    ) => ({
      can_view: true,
      can_create_objects: false,
      can_edit_objects: false,
      can_erase_objects: false,
      ...overrides,
    })

    const books = {
      personals: [
        { id: 'mine', name: 'Mine', type: 'personal', owner: 'me@tutu.fr' },
        {
          id: 'theirs',
          name: 'Theirs',
          type: 'shared',
          owner: 'other@tutu.fr',
        },
      ],
      subscriptions: [],
      globals: [],
    }

    beforeEach(() => {
      mockUseGetAddressBooksQuery.mockReturnValue({
        data: books,
        isFetching: false,
      })
    })

    it('falls back to the book type until permissions are loaded', () => {
      mockPermissionsByBook = {}
      render(<Sidebar />)
      const mine = screen.getByTestId('sidebar-item-mine')
      const theirs = screen.getByTestId('sidebar-item-theirs')
      expect(mine).toHaveAttribute('data-can-import', 'true')
      expect(mine).toHaveAttribute('data-can-export', 'true')
      expect(theirs).toHaveAttribute('data-can-import', 'false')
      expect(theirs).toHaveAttribute('data-can-export', 'true')
    })

    it('allows import on a shared book once the create right is loaded', () => {
      mockPermissionsByBook = {
        theirs: rights({ can_create_objects: true }),
      }
      render(<Sidebar />)
      expect(screen.getByTestId('sidebar-item-theirs')).toHaveAttribute(
        'data-can-import',
        'true'
      )
    })

    it('blocks import and export when loaded permissions grant nothing', () => {
      mockPermissionsByBook = {
        mine: rights({ can_view: false }),
      }
      render(<Sidebar />)
      const mine = screen.getByTestId('sidebar-item-mine')
      expect(mine).toHaveAttribute('data-can-import', 'false')
      expect(mine).toHaveAttribute('data-can-export', 'false')
    })
  })
})
