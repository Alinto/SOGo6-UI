import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { useTranslations } from 'next-intl'
import SidebarItem from '../sidebar-item'

// Mock next-intl
jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))

// Mock useCalendarVisibility hook
const mockSetCalendarVisibility = jest.fn()
const mockIsCalendarVisible = jest.fn()

jest.mock('../../../hooks/useCalendarVisibility', () => ({
  useCalendarVisibility: () => ({
    setCalendarVisibility: mockSetCalendarVisibility,
    isCalendarVisible: mockIsCalendarVisible,
  }),
}))

// Mock useProfile hook
const mockUseProfile = jest.fn(() => ({
  folderSharingDisabled: [] as string[],
}))
jest.mock('@/features/user-profile', () => ({
  useProfile: () => mockUseProfile(),
}))

const mockUpdateSubscription = jest.fn()
jest.mock('@/features/calendars/store/calendars-api', () => ({
  useGetSyncStatusQuery: () => ({ data: undefined }),
  useTriggerSyncMutation: () => [jest.fn(), { isLoading: false }],
  useUpdateSharedCalendarSubscriptionMutation: () => [
    mockUpdateSubscription,
    { isLoading: false },
  ],
}))

// Mock UI components
jest.mock('@/components/ui/checkbox', () => ({
  Checkbox: ({ checked, onCheckedChange, ...props }: any) => (
    <input
      type="checkbox"
      data-testid="calendar-checkbox"
      checked={checked}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
      {...props}
    />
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
  useSidebar: () => ({ state: 'expanded', isMobile: false }),
}))

jest.mock('@/components/ui/tooltip', () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  TooltipContent: ({
    children,
    hidden,
  }: {
    children: React.ReactNode
    hidden?: boolean
  }) => (hidden ? null : <div data-testid="tooltip-content">{children}</div>),
}))

jest.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open, onOpenChange }: any) => (
    <div data-testid="dialog" data-open={open}>
      {children}
    </div>
  ),
  DialogContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dialog-content">{children}</div>
  ),
  DialogTrigger: ({ children, asChild }: any) => (
    <div data-testid="dialog-trigger">{children}</div>
  ),
}))

jest.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-menu">{children}</div>
  ),
  DropdownMenuTrigger: ({ children, asChild }: any) => (
    <div data-testid="dropdown-menu-trigger">{children}</div>
  ),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-menu-content">{children}</div>
  ),
  DropdownMenuItem: ({ children, onClick }: any) => (
    <div data-testid="dropdown-menu-item" onClick={onClick}>
      {children}
    </div>
  ),
  DropdownMenuSeparator: () => <div data-testid="dropdown-menu-separator" />,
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
  default: ({ calendarKey }: any) => (
    <div data-testid="link-action">Link Action for {calendarKey}</div>
  ),
}))

jest.mock('../actions/import', () => ({
  __esModule: true,
  default: () => <div data-testid="import-action">Import Action</div>,
}))

jest.mock('../actions/share', () => ({
  __esModule: true,
  default: ({ id }: any) => (
    <div data-testid="share-action">Share Action for {id}</div>
  ),
}))

describe('SidebarItem', () => {
  const defaultProps = {
    name: 'Test Calendar',
    id: 'cal-123',
    color: '#3b82f6',
    isDefault: false,
    disableActions: false,
    onClick: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockUpdateSubscription.mockReturnValue({
      unwrap: jest.fn().mockResolvedValue(undefined),
    })
    mockIsCalendarVisible.mockReturnValue(true)
    mockUseProfile.mockReturnValue({ folderSharingDisabled: [] })
  })

  it('should render the calendar name', () => {
    render(<SidebarItem {...defaultProps} />)
    expect(screen.getByText('Test Calendar')).toBeInTheDocument()
  })

  it('should render checkbox with calendar visibility state', () => {
    mockIsCalendarVisible.mockReturnValue(true)
    render(<SidebarItem {...defaultProps} />)

    const checkbox = screen.getByTestId('calendar-checkbox')
    expect(checkbox).toBeChecked()
  })

  it('should toggle calendar visibility when checkbox is clicked', () => {
    mockIsCalendarVisible.mockReturnValue(true)
    render(<SidebarItem {...defaultProps} />)

    const checkbox = screen.getByTestId('calendar-checkbox')
    fireEvent.click(checkbox)

    expect(mockSetCalendarVisibility).toHaveBeenCalledWith('cal-123', false)
  })

  it('names the checkbox with the visible calendar name', () => {
    render(<SidebarItem {...defaultProps} />)

    expect(
      screen.getByRole('checkbox', { name: 'Test Calendar' })
    ).toBeInTheDocument()
  })

  it('does not toggle calendar visibility when the name is clicked', () => {
    mockIsCalendarVisible.mockReturnValue(true)
    render(<SidebarItem {...defaultProps} />)

    fireEvent.click(screen.getByText('Test Calendar'))

    expect(mockSetCalendarVisibility).not.toHaveBeenCalled()
  })

  it('should apply color to checkbox when calendar is visible', () => {
    mockIsCalendarVisible.mockReturnValue(true)
    render(<SidebarItem {...defaultProps} />)

    const checkbox = screen.getByTestId('calendar-checkbox')
    expect(checkbox).toHaveStyle({
      backgroundColor: '#3b82f6',
      borderColor: '#3b82f6',
    })
  })

  it('should apply border color only when calendar is not visible', () => {
    mockIsCalendarVisible.mockReturnValue(false)
    render(<SidebarItem {...defaultProps} />)

    const checkbox = screen.getByTestId('calendar-checkbox')
    expect(checkbox).toHaveStyle({ borderColor: '#3b82f6' })
  })

  it('should render dropdown menu with actions when actions are not disabled', () => {
    render(<SidebarItem {...defaultProps} />)

    expect(screen.getByTestId('dropdown-menu')).toBeInTheDocument()
    expect(screen.getByTestId('dropdown-menu-trigger')).toBeInTheDocument()
  })

  it('should not render dropdown menu when actions are disabled', () => {
    render(<SidebarItem {...defaultProps} disableActions={true} />)

    expect(screen.queryByTestId('dropdown-menu')).not.toBeInTheDocument()
  })

  it('should render all menu items for non-default calendar', () => {
    render(<SidebarItem {...defaultProps} isDefault={false} />)

    const menuItems = screen.getAllByTestId('dropdown-menu-item')
    // Edit, Delete, Link, Sharing, Export, Import
    expect(menuItems.length).toBeGreaterThanOrEqual(6)
  })

  it('should not render delete option for default calendar', () => {
    render(<SidebarItem {...defaultProps} isDefault={true} />)

    const menuItems = screen.getAllByTestId('dropdown-menu-item')
    expect(
      menuItems.find((item) =>
        item.textContent?.includes('sidebar.delete.string')
      )
    ).toBeUndefined()
    expect(
      menuItems.find((item) =>
        item.textContent?.includes('sidebar.import.string')
      )
    ).toBeDefined()
  })

  it('should use translations from CALENDARS namespace', () => {
    render(<SidebarItem {...defaultProps} />)
    expect(useTranslations).toHaveBeenCalledWith('CALENDARS')
  })

  it('should render EditForm when edit action is triggered', () => {
    const { container } = render(<SidebarItem {...defaultProps} />)

    // Simulate clicking edit menu item
    const menuItems = screen.getAllByTestId('dropdown-menu-item')
    const editItem = menuItems[0] // First item is usually Edit

    fireEvent.click(editItem)

    // The edit form should be rendered
    expect(screen.getByTestId('edit-form')).toBeInTheDocument()
    expect(screen.getByText(/Edit Form for Test Calendar/)).toBeInTheDocument()
  })

  it('should render DeleteAction when delete action is triggered', () => {
    render(<SidebarItem {...defaultProps} isDefault={false} />)

    const menuItems = screen.getAllByTestId('dropdown-menu-item')
    const deleteItem = menuItems[1] // Second item is Delete

    fireEvent.click(deleteItem)

    expect(screen.getByTestId('delete-action')).toBeInTheDocument()
  })

  it('should render LinkAction when link action is triggered', () => {
    render(<SidebarItem {...defaultProps} />)

    const menuItems = screen.getAllByTestId('dropdown-menu-item')
    // Find Link item (varies based on isDefault)
    const linkItem = menuItems.find((item) =>
      item.textContent?.includes('sidebar.link.string')
    )

    if (linkItem) {
      fireEvent.click(linkItem)
      expect(screen.getByTestId('link-action')).toBeInTheDocument()
    }
  })

  it('should handle calendar without color', () => {
    render(<SidebarItem {...defaultProps} color={undefined} />)

    const checkbox = screen.getByTestId('calendar-checkbox')
    expect(checkbox).toBeInTheDocument()
  })

  describe('owner of a shared calendar', () => {
    it('should display the owner email below the calendar name', () => {
      render(<SidebarItem {...defaultProps} isShared owner="test@tutu.fr" />)
      expect(screen.getByText('test@tutu.fr')).toBeInTheDocument()
    })

    it('names the checkbox with the calendar and its owner', () => {
      render(<SidebarItem {...defaultProps} isShared owner="test@tutu.fr" />)
      expect(
        screen.getByRole('checkbox', { name: 'Test Calendar test@tutu.fr' })
      ).toBeInTheDocument()
    })

    it('should add titles on the name and the owner', () => {
      render(<SidebarItem {...defaultProps} isShared owner="test@tutu.fr" />)
      expect(screen.getByText('Test Calendar')).toHaveAttribute(
        'title',
        'Test Calendar'
      )
      expect(screen.getByText('test@tutu.fr')).toHaveAttribute(
        'title',
        'test@tutu.fr'
      )
      expect(
        screen.getByTitle('Test Calendar - test@tutu.fr')
      ).toBeInTheDocument()
    })

    it('should keep the checkbox centered on the text block when an owner is shown', () => {
      const { container } = render(
        <SidebarItem {...defaultProps} isShared owner="test@tutu.fr" />
      )
      const row = screen.getByRole('checkbox', { name: /Test Calendar/ })
        .parentElement?.parentElement
      expect(row).toHaveClass('items-center', 'min-h-10')
      expect(row).not.toHaveClass('items-start')
      expect(row).not.toHaveClass('items-end')
    })

    it('should keep the checkbox vertically centered without an owner', () => {
      render(<SidebarItem {...defaultProps} />)
      expect(
        screen.getByRole('checkbox', { name: 'Test Calendar' }).parentElement
          ?.parentElement
      ).toHaveClass('items-center')
    })

    it('centers the checkbox in the collapsed sidebar despite the actions room', () => {
      render(<SidebarItem {...defaultProps} />)
      expect(
        screen.getByRole('checkbox', { name: 'Test Calendar' }).parentElement
          ?.parentElement
      ).toHaveClass('pr-8', 'group-data-[collapsible=icon]:px-0')
    })

    it('should not display the owner when the calendar is not shared', () => {
      render(<SidebarItem {...defaultProps} owner="me@tutu.fr" />)
      expect(screen.queryByText('me@tutu.fr')).not.toBeInTheDocument()
    })

    it('should hide the Sharing menu item even when the source type is local', () => {
      render(
        <SidebarItem
          {...defaultProps}
          sourceType="local"
          isShared
          owner="test@tutu.fr"
        />
      )
      const sharingItem = screen
        .getAllByTestId('dropdown-menu-item')
        .find((item) => item.textContent?.includes('sidebar.sharing.string'))
      expect(sharingItem).toBeUndefined()
    })

    const menuItemWithText = (text: string) =>
      screen
        .queryAllByTestId('dropdown-menu-item')
        .find((item) => item.textContent?.includes(text))

    it('should replace Delete with Unsubscribe for a shared calendar', () => {
      render(
        <SidebarItem
          {...defaultProps}
          calendarKey="shared-key"
          isShared
          owner="test@tutu.fr"
        />
      )

      expect(menuItemWithText('sidebar.delete.string')).toBeUndefined()
      expect(menuItemWithText('sidebar.unsubscribe.string')).toBeDefined()
    })

    it('should unsubscribe from the shared calendar on click', () => {
      render(
        <SidebarItem
          {...defaultProps}
          calendarKey="shared-key"
          isShared
          owner="test@tutu.fr"
        />
      )

      fireEvent.click(menuItemWithText('sidebar.unsubscribe.string')!)

      expect(mockUpdateSubscription).toHaveBeenCalledWith({
        key: 'shared-key',
        subscribe: false,
      })
    })

    it('should not offer Unsubscribe for a personal calendar', () => {
      render(<SidebarItem {...defaultProps} />)

      expect(menuItemWithText('sidebar.unsubscribe.string')).toBeUndefined()
      expect(menuItemWithText('sidebar.delete.string')).toBeDefined()
    })
  })

  describe('sharing action gating', () => {
    it('should show the Sharing menu item for a personal calendar when not disabled', () => {
      render(<SidebarItem {...defaultProps} sourceType={undefined} />)

      const menuItems = screen.getAllByTestId('dropdown-menu-item')
      const sharingItem = menuItems.find((item) =>
        item.textContent?.includes('sidebar.sharing.string')
      )
      expect(sharingItem).toBeDefined()
    })

    it('should hide the Sharing menu item for a shared calendar', () => {
      render(<SidebarItem {...defaultProps} sourceType="shared" />)

      const menuItems = screen.getAllByTestId('dropdown-menu-item')
      const sharingItem = menuItems.find((item) =>
        item.textContent?.includes('sidebar.sharing.string')
      )
      expect(sharingItem).toBeUndefined()
    })

    it('should hide the import menu item for a subscription calendar', () => {
      render(<SidebarItem {...defaultProps} sourceType="subscription" />)

      const menuItems = screen.getAllByTestId('dropdown-menu-item')
      const importItem = menuItems.find((item) =>
        item.textContent?.includes('sidebar.import.string')
      )
      expect(importItem).toBeUndefined()
    })

    it('should hide the Sharing menu item for a subscription calendar', () => {
      render(<SidebarItem {...defaultProps} sourceType="subscription" />)

      const menuItems = screen.getAllByTestId('dropdown-menu-item')
      const sharingItem = menuItems.find((item) =>
        item.textContent?.includes('sidebar.sharing.string')
      )
      expect(sharingItem).toBeUndefined()
    })

    it('should hide the Sharing menu item when folderSharingDisabled includes "calendar"', () => {
      mockUseProfile.mockReturnValue({ folderSharingDisabled: ['calendar'] })
      render(<SidebarItem {...defaultProps} />)

      const menuItems = screen.getAllByTestId('dropdown-menu-item')
      const sharingItem = menuItems.find((item) =>
        item.textContent?.includes('sidebar.sharing.string')
      )
      expect(sharingItem).toBeUndefined()
    })

    it('should render ShareCalendarAction when the sharing action is triggered', () => {
      render(<SidebarItem {...defaultProps} />)

      const menuItems = screen.getAllByTestId('dropdown-menu-item')
      const sharingItem = menuItems.find((item) =>
        item.textContent?.includes('sidebar.sharing.string')
      )
      fireEvent.click(sharingItem!)

      expect(screen.getByTestId('share-action')).toBeInTheDocument()
    })
  })
})
