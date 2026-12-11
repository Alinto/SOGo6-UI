import { fireEvent, render, screen } from '@testing-library/react'
import AppRail from '../app-rail'

const mockPush = jest.fn()
const mockNavigateApp = jest.fn()
const mockCloseOverlay = jest.fn()
const mockToggleSidebar = jest.fn()
const mockUsePathname = jest.fn()
const mockUseGetFoldersQuery = jest.fn()
const mockUseProfile = jest.fn()
const mockUseSidebar = jest.fn()
const mockCreate = jest.fn()
const mockUseCurrentModuleCreateAction = jest.fn()
let mockOfflineView: { kind: string; target?: string } = { kind: 'route' }
let mockNetwork = { isOnline: true, isProbing: false }

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${JSON.stringify(values)}` : key,
}))

jest.mock('@/lib/i18n/navigation', () => ({
  usePathname: () => mockUsePathname(),
  useRouter: () => ({ push: mockPush }),
  Link: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

jest.mock('@/features/offline/offline-nav-context', () => ({
  useOfflineNav: () => ({
    view: mockOfflineView,
    navigateApp: mockNavigateApp,
    closeOverlay: mockCloseOverlay,
  }),
}))

jest.mock('@/features/offline/network/use-network-status', () => ({
  useNetworkStatus: () => mockNetwork,
}))

jest.mock('@/components/ui/sidebar', () => ({
  useSidebar: () => mockUseSidebar(),
}))

jest.mock('@/components/ui/tooltip', () => ({
  TooltipWrapper: ({ children, content }: any) => (
    <span data-testid="tooltip" data-content={content}>
      {children}
    </span>
  ),
}))

jest.mock('@/features/mails/store/mails-api', () => ({
  useGetFoldersQuery: (...args: unknown[]) => mockUseGetFoldersQuery(...args),
}))

jest.mock('@/hooks/use-module-create-action', () => ({
  useCurrentModuleCreateAction: () => mockUseCurrentModuleCreateAction(),
}))

jest.mock('@/features/user-profile', () => ({
  useProfile: () => mockUseProfile(),
}))

const inbox = (unseen_count: number) => ({
  name: 'INBOX',
  path: 'INBOX',
  type: 'INBOX',
  unseen_count,
})

describe('AppRail', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockOfflineView = { kind: 'route' }
    mockNetwork = { isOnline: true, isProbing: false }
    mockUsePathname.mockReturnValue('/u/0/INBOX')
    mockUseSidebar.mockReturnValue({
      open: true,
      toggleSidebar: mockToggleSidebar,
    })
    mockUseProfile.mockReturnValue({ moduleAccess: [], isLoading: false })
    mockUseGetFoldersQuery.mockReturnValue({ data: [inbox(0)] })
    mockUseCurrentModuleCreateAction.mockReturnValue({
      label: 'new_message',
      icon: () => <svg data-testid="create-icon" />,
      onClick: mockCreate,
    })
  })

  describe('structure', () => {
    it('is a labelled navigation landmark, hidden below the md breakpoint', () => {
      render(<AppRail />)

      const nav = screen.getByRole('navigation', { name: 'rail.label.string' })
      expect(nav).toHaveClass('hidden', 'md:flex', 'w-(--app-rail-width)')
    })

    it('renders the four modules in order with accessible names and tooltips', () => {
      render(<AppRail />)

      const nav = screen.getByRole('navigation')
      const buttons = Array.from(nav.querySelectorAll('ul button'))
      expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
        'mail.string',
        'calendar.string',
        'address_book.string',
        'tasks.string',
      ])
      expect(
        screen
          .getAllByTestId('tooltip')
          .map((tooltip) => tooltip.getAttribute('data-content'))
      ).toEqual(
        expect.arrayContaining([
          'mail.string',
          'address_book.string',
          'calendar.string',
          'tasks.string',
        ])
      )
    })
  })

  describe('active module', () => {
    it.each([
      ['/u/0/INBOX', 'mail.string'],
      ['/address_books', 'address_book.string'],
      ['/calendars/week', 'calendar.string'],
      ['/tasks', 'tasks.string'],
    ])('marks the module of %s as the current page', (pathname, label) => {
      mockUsePathname.mockReturnValue(pathname)
      render(<AppRail />)

      const current = screen
        .getAllByRole('button')
        .filter((button) => button.getAttribute('aria-current') === 'page')
      expect(current).toHaveLength(1)
      expect(current[0]).toHaveAttribute('aria-label', label)
      expect(current[0]).toHaveClass('bg-rail-active')
    })

    it('marks no module on the settings pages', () => {
      mockUsePathname.mockReturnValue('/user_settings/general')
      render(<AppRail />)

      expect(
        screen
          .getAllByRole('button')
          .filter((button) => button.hasAttribute('aria-current'))
      ).toHaveLength(0)
    })

    it('marks the module shown in the offline overlay', () => {
      mockOfflineView = { kind: 'unavailable', target: 'calendar' }
      render(<AppRail />)

      expect(
        screen.getByRole('button', { name: 'calendar.string' })
      ).toHaveAttribute('aria-current', 'page')
      expect(
        screen.getByRole('button', { name: 'mail.string' })
      ).not.toHaveAttribute('aria-current')
    })
  })

  describe('navigation', () => {
    it('opens the inbox for mail', () => {
      mockUsePathname.mockReturnValue('/calendars')
      render(<AppRail />)

      fireEvent.click(screen.getByRole('button', { name: 'mail.string' }))
      expect(mockPush).toHaveBeenCalledWith('/u/0/INBOX')
    })

    it.each([
      ['address_book.string', '/address_books'],
      ['calendar.string', '/calendars'],
      ['tasks.string', '/tasks'],
    ])('goes through navigateApp for %s', (label, href) => {
      render(<AppRail />)

      fireEvent.click(screen.getByRole('button', { name: label }))
      expect(mockNavigateApp).toHaveBeenCalledWith(href)
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('closes the offline overlay instead of reloading the mail page offline', () => {
      mockNetwork = { isOnline: false, isProbing: false }
      mockOfflineView = { kind: 'unavailable', target: 'calendar' }
      render(<AppRail />)

      fireEvent.click(screen.getByRole('button', { name: 'mail.string' }))
      expect(mockCloseOverlay).toHaveBeenCalled()
      expect(mockPush).not.toHaveBeenCalled()
    })
  })

  describe('unread badge', () => {
    it('reads the INBOX of the main account', () => {
      render(<AppRail />)

      expect(mockUseGetFoldersQuery).toHaveBeenCalledWith(
        { accountId: '0' },
        { skip: false }
      )
    })

    it('is hidden when there is no unread message', () => {
      render(<AppRail />)

      expect(
        screen.queryByTestId('app-rail-unread-badge')
      ).not.toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'mail.string' })
      ).toBeInTheDocument()
    })

    it('is hidden while the folders are not loaded', () => {
      mockUseGetFoldersQuery.mockReturnValue({ data: undefined })
      render(<AppRail />)

      expect(
        screen.queryByTestId('app-rail-unread-badge')
      ).not.toBeInTheDocument()
    })

    it('shows the count and gives the exact count in the accessible name', () => {
      mockUseGetFoldersQuery.mockReturnValue({
        data: [{ ...inbox(5), type: undefined }],
      })
      render(<AppRail />)

      expect(screen.getByTestId('app-rail-unread-badge')).toHaveTextContent(
        /^5$/
      )
      expect(
        screen.getByRole('button', {
          name: 'rail.mail_unread.string:{"count":5}',
        })
      ).toBeInTheDocument()
    })

    it('caps the visible count at 99+', () => {
      mockUseGetFoldersQuery.mockReturnValue({ data: [inbox(152)] })
      render(<AppRail />)

      expect(screen.getByTestId('app-rail-unread-badge')).toHaveTextContent(
        '99+'
      )
      expect(
        screen.getByRole('button', {
          name: 'rail.mail_unread.string:{"count":152}',
        })
      ).toBeInTheDocument()
    })

    it('does not query the folders when the user has no mail module', () => {
      mockUseProfile.mockReturnValue({
        moduleAccess: ['calendar', 'contact'],
        isLoading: false,
      })
      mockUseGetFoldersQuery.mockReturnValue({ data: undefined })
      render(<AppRail />)

      expect(mockUseGetFoldersQuery).toHaveBeenCalledWith(
        { accountId: '0' },
        { skip: true }
      )
    })
  })

  describe('side panel toggle', () => {
    it('collapses the open side panel', () => {
      render(<AppRail />)

      const toggle = screen.getByRole('button', {
        name: 'rail.collapse_panel.string',
      })
      expect(toggle).toHaveAttribute('aria-expanded', 'true')
      fireEvent.click(toggle)
      expect(mockToggleSidebar).toHaveBeenCalledTimes(1)
    })

    it('expands the collapsed side panel', () => {
      mockUseSidebar.mockReturnValue({
        open: false,
        toggleSidebar: mockToggleSidebar,
      })
      render(<AppRail />)

      expect(
        screen.getByRole('button', { name: 'rail.expand_panel.string' })
      ).toHaveAttribute('aria-expanded', 'false')
    })
  })

  describe('create button', () => {
    it('is not in the rail while the side panel (and its own button) is open', () => {
      render(<AppRail />)

      expect(screen.queryByTestId('app-rail-create')).not.toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'inbox.string' })
      ).toContainElement(screen.getByTestId('app-rail-logo'))
    })

    it("shows the current module's create action when the side panel is hidden", () => {
      mockUseSidebar.mockReturnValue({
        open: false,
        toggleSidebar: mockToggleSidebar,
      })
      render(<AppRail />)

      const create = screen.getByRole('button', { name: 'new_message' })
      expect(create).toHaveAttribute('data-testid', 'app-rail-create')
      // It takes the logo's place, above the modules.
      expect(screen.queryByTestId('app-rail-logo')).not.toBeInTheDocument()
      expect(
        create.compareDocumentPosition(
          screen.getByRole('button', { name: 'mail.string' })
        ) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
      fireEvent.click(create)
      expect(mockCreate).toHaveBeenCalledTimes(1)
    })

    it('keeps the logo outside the modules that can create something', () => {
      mockUseSidebar.mockReturnValue({
        open: false,
        toggleSidebar: mockToggleSidebar,
      })
      mockUseCurrentModuleCreateAction.mockReturnValue(null)
      render(<AppRail />)

      expect(screen.queryByTestId('app-rail-create')).not.toBeInTheDocument()
      expect(screen.getByTestId('app-rail-logo')).toBeInTheDocument()
    })
  })
})
