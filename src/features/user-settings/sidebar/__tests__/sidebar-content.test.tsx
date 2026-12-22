import { fireEvent, render, screen } from '@testing-library/react'

// --- Mocks ---

jest.mock('../content', () => ({
  useNavGroups: jest.fn(() => [
    {
      id: 'account',
      title: 'US_SIDEBAR.groups.account.string',
      url: '/user_settings/account',
      icon: () => null,
      items: [
        {
          id: 'profile',
          title: 'US_SIDEBAR.items.profile.string',
          url: '/user_settings/account#profile',
          icon: () => null,
        },
        {
          id: 'preferences',
          title: 'US_SIDEBAR.items.preferences.string',
          url: '/user_settings/account#preferences',
          icon: () => null,
        },
      ],
    },
    {
      id: 'mail',
      title: 'US_SIDEBAR.groups.mail.string',
      url: '/user_settings/mail',
      icon: () => null,
      items: [
        {
          id: 'filters',
          title: 'US_SIDEBAR.items.filters.string',
          url: '/user_settings/mail#filters',
          icon: () => null,
        },
      ],
    },
  ]),
}))

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))

const mockUsePathname = jest.fn(() => '/user_settings/account')

jest.mock('@/lib/i18n/navigation', () => ({
  Link: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  usePathname: () => mockUsePathname(),
}))

const mockSetOpenMobile = jest.fn()
let mockIsMobile = false

jest.mock('@/components/ui/sidebar', () => {
  const { Slot } = jest.requireActual('@radix-ui/react-slot')
  return {
    SidebarGroup: ({ children }: any) => <div>{children}</div>,
    SidebarGroupContent: ({ children }: any) => <div>{children}</div>,
    SidebarMenu: ({ children }: any) => <ul>{children}</ul>,
    SidebarInput: (props: any) => <input {...props} />,
    SidebarMenuItem: ({ children }: any) => <li>{children}</li>,
    SidebarMenuButton: ({ children, isActive }: any) => (
      <Slot data-active={isActive ? 'true' : 'false'}>{children}</Slot>
    ),
    useSidebar: () => ({
      isMobile: mockIsMobile,
      setOpenMobile: mockSetOpenMobile,
    }),
  }
})

const mockScrollToTop = jest.fn()
const mockScrollToSection = jest.fn((..._args: unknown[]) => true)

jest.mock('../../components/settings-scroll', () => ({
  scrollSettingsToTop: (...args: unknown[]) => mockScrollToTop(...args),
  scrollToSettingsSection: (...args: unknown[]) => mockScrollToSection(...args),
}))

// --- Tests ---

import { Sidebar } from '../sidebar-content'

const link = (name: string) => screen.getByRole('link', { name })

describe('Sidebar (user-settings)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockIsMobile = false
    mockUsePathname.mockReturnValue('/user_settings/account')
  })

  it('lists the groups only, as links to their page', () => {
    render(<Sidebar />)
    expect(screen.getAllByRole('link')).toHaveLength(2)
    expect(link('US_SIDEBAR.groups.mail.string')).toHaveAttribute(
      'href',
      '/user_settings/mail'
    )
    expect(
      screen.queryByText('US_SIDEBAR.items.filters.string')
    ).not.toBeInTheDocument()
  })

  it('highlights the group of the current page', () => {
    render(<Sidebar />)
    const account = link('US_SIDEBAR.groups.account.string')
    expect(account).toHaveAttribute('data-active', 'true')
    expect(account).toHaveAttribute('aria-current', 'page')
    const mail = link('US_SIDEBAR.groups.mail.string')
    expect(mail).toHaveAttribute('data-active', 'false')
    expect(mail).not.toHaveAttribute('aria-current')
  })

  it('follows the page', () => {
    mockUsePathname.mockReturnValue('/user_settings/mail')
    render(<Sidebar />)
    expect(link('US_SIDEBAR.groups.mail.string')).toHaveAttribute(
      'data-active',
      'true'
    )
  })

  it('shows the title and the search field', () => {
    render(<Sidebar />)
    expect(
      screen.getByRole('heading', { name: 'US_SIDEBAR.title.string' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('searchbox', {
        name: 'US_SIDEBAR.search.placeholder.string',
      })
    ).toBeInTheDocument()
  })

  it('goes back to the top when the current group is clicked', () => {
    render(<Sidebar />)
    const event = fireEvent.click(link('US_SIDEBAR.groups.account.string'))
    expect(mockScrollToTop).toHaveBeenCalledWith(
      '/user_settings/account',
      'profile'
    )
    expect(event).toBe(false)
  })

  it('lets the link of another group navigate', () => {
    render(<Sidebar />)
    const event = fireEvent.click(link('US_SIDEBAR.groups.mail.string'))
    expect(mockScrollToTop).not.toHaveBeenCalled()
    expect(event).toBe(true)
  })

  describe('search', () => {
    const type = (value: string) =>
      fireEvent.change(screen.getByRole('searchbox'), { target: { value } })

    it('lists the matching sections instead of the groups', () => {
      render(<Sidebar />)
      type('filt')
      expect(screen.getAllByRole('link')).toHaveLength(1)
      expect(
        link('US_SIDEBAR.items.filters.string US_SIDEBAR.groups.mail.string')
      ).toHaveAttribute('href', '/user_settings/mail#filters')
    })

    it('ignores case and accents', () => {
      render(<Sidebar />)
      type('  PRÉFÉR')
      expect(screen.getAllByRole('link')).toHaveLength(1)
    })

    it('lists every section of a matching group', () => {
      render(<Sidebar />)
      type('groups.account')
      expect(screen.getAllByRole('link')).toHaveLength(2)
    })

    it('says when nothing matches', () => {
      render(<Sidebar />)
      type('zzz')
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
      expect(
        screen.getByText('US_SIDEBAR.search.no_results.string')
      ).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent(
        'US_SIDEBAR.search.results.string'
      )
    })

    it('scrolls on the current page and clears the search', () => {
      render(<Sidebar />)
      type('prefer')
      const event = fireEvent.click(
        link(
          'US_SIDEBAR.items.preferences.string US_SIDEBAR.groups.account.string'
        )
      )
      expect(mockScrollToSection).toHaveBeenCalledWith(
        '/user_settings/account',
        'preferences'
      )
      expect(event).toBe(false)
      expect(screen.getByRole('searchbox')).toHaveValue('')
      expect(screen.getAllByRole('link')).toHaveLength(2)
    })

    it('Escape clears the search', () => {
      render(<Sidebar />)
      type('filt')
      fireEvent.keyDown(screen.getByRole('searchbox'), { key: 'Escape' })
      expect(link('US_SIDEBAR.groups.mail.string')).toBeInTheDocument()
    })
  })

  it('closes the mobile drawer when a link is used', () => {
    mockIsMobile = true
    render(<Sidebar />)
    fireEvent.click(link('US_SIDEBAR.groups.mail.string'))
    expect(mockSetOpenMobile).toHaveBeenCalledWith(false)
  })
})
