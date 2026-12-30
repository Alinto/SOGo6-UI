import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import NavigationToggler from '../navigation-toggler'

const mockNavigateApp = jest.fn()
const mockPush = jest.fn()
const mockUsePathname = jest.fn()

jest.mock('@/lib/i18n/navigation', () => ({
  usePathname: () => mockUsePathname(),
  useRouter: () => ({ push: mockPush }),
}))

jest.mock('@/features/offline/offline-nav-context', () => ({
  useOfflineNav: () => ({
    view: { kind: 'route' },
    navigateApp: mockNavigateApp,
    closeOverlay: jest.fn(),
  }),
}))

jest.mock('@/features/offline/network/use-network-status', () => ({
  useNetworkStatus: () => ({ isOnline: true, isProbing: false }),
}))

const LABELS = [
  'mail.string',
  'calendar.string',
  'address_book.string',
  'tasks.string',
]

describe('NavigationToggler', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUsePathname.mockReturnValue('/u/0/INBOX')
  })

  it('is a named navigation with one named button per module', () => {
    render(<NavigationToggler className="custom" />)
    expect(
      screen.getByRole('navigation', { name: 'rail.label.string' })
    ).toHaveClass('custom')
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(4)
    LABELS.forEach((label, index) => {
      expect(buttons[index]).toHaveAccessibleName(label)
      expect(buttons[index]).toHaveAttribute('title', label)
    })
    // They change the page: not tabs.
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  })

  it.each([
    ['/u/0/INBOX/123', 'mail.string'],
    ['/address_books/personal/abc', 'address_book.string'],
    ['/calendars/', 'calendar.string'],
    ['/tasks', 'tasks.string'],
    ['/user_settings/mail', null],
    ['', null],
  ])('marks the current module of %s', (pathname, label) => {
    mockUsePathname.mockReturnValue(pathname)
    render(<NavigationToggler />)
    const current = screen
      .getAllByRole('button')
      .filter((button) => button.getAttribute('aria-current') === 'page')
    expect(current.map((button) => button.title)).toEqual(label ? [label] : [])
  })

  it('follows the page', () => {
    const { rerender } = render(<NavigationToggler />)
    mockUsePathname.mockReturnValue('/calendars')
    rerender(<NavigationToggler />)
    expect(
      screen.getByRole('button', { name: 'calendar.string' })
    ).toHaveAttribute('aria-current', 'page')
  })

  it('goes to the module', async () => {
    mockUsePathname.mockReturnValue('/calendars')
    render(<NavigationToggler />)
    await userEvent.click(screen.getByRole('button', { name: 'mail.string' }))
    expect(mockPush).toHaveBeenCalledWith('/u/0/INBOX')
    await userEvent.click(screen.getByRole('button', { name: 'tasks.string' }))
    expect(mockNavigateApp).toHaveBeenCalledWith('/tasks')
  })

  it('stays where it is on the current module', async () => {
    render(<NavigationToggler />)
    await userEvent.click(screen.getByRole('button', { name: 'mail.string' }))
    expect(mockPush).not.toHaveBeenCalled()
  })
})
