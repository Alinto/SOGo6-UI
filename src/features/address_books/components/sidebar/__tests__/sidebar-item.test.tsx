import '@testing-library/jest-dom'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import React from 'react'
import SidebarItem from '../sidebar-item'

// Mock next-intl
jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))

const mockPush = jest.fn()

// Mock i18n navigation hooks
jest.mock('@/lib/i18n/navigation', () => ({
  usePathname: jest.fn(),
  useRouter: jest.fn(() => ({
    push: mockPush,
  })),
}))

jest.mock('next/navigation', () => ({
  useParams: jest.fn(() => ({})),
}))

const mockUseProfile = jest.fn(() => ({
  folderSharingDisabled: [] as string[],
}))
jest.mock('@/features/user-profile', () => ({
  useProfile: () => mockUseProfile(),
}))

jest.mock('@/components/ui/app-icon', () => ({
  AppIcon: ({ name, ...props }: any) => (
    <span data-testid={`dynamic-icon-${name}`} {...props}>
      {name}-icon
    </span>
  ),
}))

jest.mock('@/components/ui/sidebar', () => ({
  SidebarMenuItem: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="sidebar-menu-item">{children}</div>
  ),
  SidebarMenuAction: ({ children, className }: any) => (
    <div data-testid="sidebar-menu-action" className={className}>
      {children}
    </div>
  ),
}))

jest.mock('@/hooks/use-mobile', () => ({
  useIsMobile: jest.fn(() => false),
}))

jest.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children }: any) => <div data-testid="dialog">{children}</div>,
  DialogContent: ({ children }: any) => (
    <div data-testid="dialog-content">{children}</div>
  ),
  DialogTrigger: ({ children }: any) => (
    <div data-testid="dialog-trigger">{children}</div>
  ),
}))

jest.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: any) => (
    <div data-testid="dropdown-menu">{children}</div>
  ),
  DropdownMenuTrigger: ({ children }: any) => (
    <div data-testid="dropdown-menu-trigger">{children}</div>
  ),
  DropdownMenuContent: ({ children }: any) => (
    <div data-testid="dropdown-menu-content">{children}</div>
  ),
  DropdownMenuItem: ({ children, ...props }: any) => (
    <div data-testid="dropdown-menu-item" {...props}>
      {children}
    </div>
  ),
  DropdownMenuSeparator: () => <div data-testid="dropdown-menu-separator" />,
}))

jest.mock('@/components/ui/sidebar', () => ({
  SidebarMenuItem: ({ children }: any) => (
    <div data-testid="sidebar-menu-item">{children}</div>
  ),
  SidebarMenuButton: ({ children, isActive, ...props }: any) => (
    <button data-testid="sidebar-menu-button" data-active={isActive} {...props}>
      {children}
    </button>
  ),
  SidebarMenuAction: ({ children, ...props }: any) => (
    <div data-testid="sidebar-menu-action" {...props}>
      {children}
    </div>
  ),
}))

jest.mock('lucide-react', () => {
  const icon = (name: string) => {
    const Icon = () => <span data-testid={`icon-${name}`} />
    Icon.displayName = name
    return Icon
  }
  return {
    MoreVertical: () => <span data-testid="more-vertical" />,
    Download: icon('download'),
    Link2: icon('link'),
    LogOut: icon('log-out'),
    Pencil: icon('pencil'),
    Share2: icon('share'),
    Smartphone: icon('smartphone'),
    Trash2: icon('trash'),
    Upload: icon('upload'),
  }
})

const mockUpdateSubscription = jest.fn(() => ({
  unwrap: () => Promise.resolve(),
}))
jest.mock('@/features/address_books/store/address-books-api', () => ({
  useUpdateSharedAddressBookSubscriptionMutation: () => [
    mockUpdateSubscription,
    { isLoading: false },
  ],
}))

// Mock action components
jest.mock('../forms/edit', () => ({
  __esModule: true,
  default: ({ id, name, color, onClose }: any) => (
    <div data-testid="edit-form">
      Edit Form for {name} (ID: {id})
    </div>
  ),
}))

jest.mock('../actions/delete', () => ({
  __esModule: true,
  default: ({ id }: any) => (
    <div data-testid="delete-action">Delete Action for {id}</div>
  ),
}))

jest.mock('../actions/link', () => ({
  __esModule: true,
  default: ({ id }: any) => (
    <div data-testid="link-action">Link Action for {id}</div>
  ),
}))

jest.mock('../actions/share', () => ({
  __esModule: true,
  default: ({ id, name }: any) => (
    <div data-testid="share-action">
      Share Action for {name} (ID: {id})
    </div>
  ),
}))

describe('SidebarItem', () => {
  const defaultProps = {
    name: 'Test Book',
    id: 'test-book-id',
    onClick: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should use translations from ADDRESS_BOOKS_SIDEBAR namespace', () => {
    render(<SidebarItem {...defaultProps} />)

    expect(useTranslations).toHaveBeenCalledWith('ADDRESS_BOOKS_SIDEBAR')
    expect(useTranslations).toHaveBeenCalledWith('FORM_COMMONS')
  })
  it('navigates to the correct address book when clicked', () => {
    const { getByTestId } = render(<SidebarItem {...defaultProps} />)

    getByTestId('sidebar-menu-button').click()

    expect(mockPush).toHaveBeenCalledWith('/address_books/test-book-id')
  })

  it('marks the item active when it matches the current book route', () => {
    jest.mocked(useParams).mockReturnValue({ book_id: 'test-book-id' })

    const { getByTestId } = render(<SidebarItem {...defaultProps} />)

    expect(getByTestId('sidebar-menu-button')).toHaveAttribute(
      'data-active',
      'true'
    )
  })

  it('renders the dynamic icon when icon prop is passed', () => {
    const props = { ...defaultProps, icon: 'contact-2' as const }
    const { getByTestId } = render(<SidebarItem {...props} />)

    expect(getByTestId('dynamic-icon-contact-2')).toBeInTheDocument()
  })

  it('shows dropdown actions when clicking the action button', () => {
    const { getByTestId, getAllByTestId } = render(
      <SidebarItem {...defaultProps} />
    )

    getByTestId('sidebar-menu-action').click()

    expect(getAllByTestId('dropdown-menu-item').length).toBeGreaterThan(0)
  })

  it('does not show delete option when isDefault is true', () => {
    const props = { ...defaultProps, isDefault: true }
    const { getByTestId, queryByText } = render(<SidebarItem {...props} />)

    getByTestId('sidebar-menu-action').click()

    expect(queryByText('delete.default.string')).toBeNull()
  })

  describe('import / export permissions', () => {
    it('offers import and export by default', () => {
      const { getByTestId, queryByText } = render(
        <SidebarItem {...defaultProps} />
      )
      getByTestId('sidebar-menu-action').click()
      expect(queryByText('options.import.string')).not.toBeNull()
      expect(queryByText('options.export.string')).not.toBeNull()
    })

    it('hides import when canImport is false', () => {
      const { getByTestId, queryByText } = render(
        <SidebarItem {...defaultProps} canImport={false} />
      )
      getByTestId('sidebar-menu-action').click()
      expect(queryByText('options.import.string')).toBeNull()
      expect(queryByText('options.export.string')).not.toBeNull()
    })

    it('hides export when canExport is false', () => {
      const { getByTestId, queryByText } = render(
        <SidebarItem {...defaultProps} canExport={false} />
      )
      getByTestId('sidebar-menu-action').click()
      expect(queryByText('options.export.string')).toBeNull()
      expect(queryByText('options.import.string')).not.toBeNull()
    })

    it('defaults canImport and canExport to writable', () => {
      const { getByTestId, queryByText } = render(
        <SidebarItem {...defaultProps} writable={false} />
      )
      getByTestId('sidebar-menu-action').click()
      expect(queryByText('options.import.string')).toBeNull()
      expect(queryByText('options.export.string')).toBeNull()
    })
  })

  it('displays the owner email below the name when provided', () => {
    const { getByText } = render(
      <SidebarItem {...defaultProps} owner="test@tutu.fr" />
    )

    expect(getByText('Test Book')).toBeInTheDocument()
    expect(getByText('test@tutu.fr')).toBeInTheDocument()
  })

  it('adds titles on the name and the owner', () => {
    const { getByText } = render(
      <SidebarItem {...defaultProps} owner="test@tutu.fr" />
    )

    expect(getByText('Test Book')).toHaveAttribute('title', 'Test Book')
    expect(getByText('test@tutu.fr')).toHaveAttribute('title', 'test@tutu.fr')
  })

  it('does not display any owner when none is provided', () => {
    const { queryByText } = render(<SidebarItem {...defaultProps} />)

    expect(queryByText(/@/)).toBeNull()
  })

  it('does not render actions when disableActions is true', () => {
    const props = { ...defaultProps, disableActions: true }
    const { queryByTestId } = render(<SidebarItem {...props} />)

    expect(queryByTestId('sidebar-menu-action')).toBeNull()
  })

  describe('shared address books', () => {
    it('replaces Delete with Unsubscribe', () => {
      const { queryByText, getByText } = render(
        <SidebarItem {...defaultProps} isShared owner="team-lead@example.com" />
      )

      expect(queryByText('delete.default.string')).toBeNull()
      expect(getByText('options.unsubscribe.string')).toBeInTheDocument()
    })

    it('unsubscribes from the shared address book on click', () => {
      const { getByText } = render(<SidebarItem {...defaultProps} isShared />)

      fireEvent.click(getByText('options.unsubscribe.string'))

      expect(mockUpdateSubscription).toHaveBeenCalledWith({
        key: 'test-book-id',
        subscribe: false,
      })
    })

    it('redirects to all contacts after unsubscribing from the open book', async () => {
      jest.mocked(useParams).mockReturnValue({ book_id: 'test-book-id' })
      const { getByText } = render(<SidebarItem {...defaultProps} isShared />)

      fireEvent.click(getByText('options.unsubscribe.string'))

      await waitFor(() =>
        expect(mockPush).toHaveBeenCalledWith('/address_books/all')
      )
    })

    it('stays on the current route when unsubscribing from another book', async () => {
      jest.mocked(useParams).mockReturnValue({ book_id: 'other-book-id' })
      const { getByText } = render(<SidebarItem {...defaultProps} isShared />)

      fireEvent.click(getByText('options.unsubscribe.string'))

      await waitFor(() => expect(mockUpdateSubscription).toHaveBeenCalled())
      await Promise.resolve()
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('stays on the current route when unsubscribing fails', async () => {
      jest.mocked(useParams).mockReturnValue({ book_id: 'test-book-id' })
      mockUpdateSubscription.mockReturnValueOnce({
        unwrap: () => Promise.reject(new Error('failed')),
      })
      const { getByText } = render(<SidebarItem {...defaultProps} isShared />)

      fireEvent.click(getByText('options.unsubscribe.string'))

      await waitFor(() => expect(mockUpdateSubscription).toHaveBeenCalled())
      await Promise.resolve()
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('keeps Delete and no Unsubscribe for personal address books', () => {
      const { queryByText, getByText } = render(
        <SidebarItem {...defaultProps} />
      )

      expect(getByText('delete.default.string')).toBeInTheDocument()
      expect(queryByText('options.unsubscribe.string')).toBeNull()
    })
  })
})
