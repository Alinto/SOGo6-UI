import { act, fireEvent, render, screen } from '@testing-library/react'

// --- Mocks ---

jest.mock('../content', () => ({
  useNavGroups: jest.fn(() => [
    {
      id: 'account',
      title: 'US_SIDEBAR.groups.account.string',
      url: '/user_settings/account',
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
    SidebarGroupLabel: ({ children }: any) => <div>{children}</div>,
    SidebarGroupContent: ({ children }: any) => <div>{children}</div>,
    SidebarMenu: ({ children }: any) => <ul>{children}</ul>,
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

const mockScrollToSection = jest.fn((..._args: unknown[]) => true)

jest.mock('../../components/settings-scroll', () => {
  const actual = jest.requireActual('../../components/settings-scroll')
  return {
    ...actual,
    scrollToSettingsSection: (...args: unknown[]) =>
      mockScrollToSection(...args),
  }
})

// --- Tests ---

import {
  clearActiveSettingsSection,
  setActiveSettingsSection,
} from '../../components/settings-scroll'
import { Sidebar } from '../sidebar-content'

const link = (name: string) => screen.getByRole('link', { name })

describe('Sidebar (user-settings)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockIsMobile = false
    mockUsePathname.mockReturnValue('/user_settings/account')
    act(() => clearActiveSettingsSection())
  })

  it('renders the group labels as plain text, not as buttons', () => {
    render(<Sidebar />)
    expect(
      screen.getByText('US_SIDEBAR.groups.account.string')
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('links each entry to its section anchor', () => {
    render(<Sidebar />)
    expect(link('US_SIDEBAR.items.filters.string')).toHaveAttribute(
      'href',
      '/user_settings/mail#filters'
    )
  })

  it('highlights the first section of the current group page by default', () => {
    render(<Sidebar />)
    const profile = link('US_SIDEBAR.items.profile.string')
    expect(profile).toHaveAttribute('data-active', 'true')
    expect(profile).toHaveAttribute('aria-current', 'location')
    expect(link('US_SIDEBAR.items.preferences.string')).toHaveAttribute(
      'data-active',
      'false'
    )
  })

  it('follows the section reported by the page while scrolling', () => {
    render(<Sidebar />)
    act(() => setActiveSettingsSection('/user_settings/account', 'preferences'))
    expect(link('US_SIDEBAR.items.preferences.string')).toHaveAttribute(
      'data-active',
      'true'
    )
    expect(link('US_SIDEBAR.items.profile.string')).toHaveAttribute(
      'data-active',
      'false'
    )
  })

  it('highlights nothing in the groups of other pages', () => {
    render(<Sidebar />)
    const filters = link('US_SIDEBAR.items.filters.string')
    expect(filters).toHaveAttribute('data-active', 'false')
    expect(filters).not.toHaveAttribute('aria-current')
  })

  it('scrolls to the section instead of navigating on the current page', () => {
    render(<Sidebar />)
    const event = fireEvent.click(link('US_SIDEBAR.items.preferences.string'))
    expect(mockScrollToSection).toHaveBeenCalledWith(
      '/user_settings/account',
      'preferences'
    )
    // fireEvent returns false when the default action was prevented
    expect(event).toBe(false)
  })

  it('lets the link navigate to another group page', () => {
    render(<Sidebar />)
    const event = fireEvent.click(link('US_SIDEBAR.items.filters.string'))
    expect(mockScrollToSection).not.toHaveBeenCalled()
    expect(event).toBe(true)
  })

  it('closes the mobile drawer when a link is used', () => {
    mockIsMobile = true
    render(<Sidebar />)
    fireEvent.click(link('US_SIDEBAR.items.filters.string'))
    expect(mockSetOpenMobile).toHaveBeenCalledWith(false)
  })
})
