import { render, screen } from '@testing-library/react'
import { AppSidebar } from '../app-sidebar'

const mockUseSidebar = jest.fn()

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/lib/i18n/navigation', () => ({
  Link: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

jest.mock('@/features/mails/hooks/use-expand-sidebar-on-mail-drag', () => ({
  useExpandSidebarOnMailDrag: jest.fn(),
}))

// Mock the UI components
jest.mock('@/components/ui/sidebar', () => ({
  Sidebar: ({ children, collapsible, ...props }: any) => (
    <div data-testid="sidebar" data-collapsible={collapsible} {...props}>
      {children}
    </div>
  ),
  SidebarContent: ({ children, className, style, ...props }: any) => (
    <div
      data-testid="sidebar-content"
      className={className}
      style={style}
      {...props}
    >
      {children}
    </div>
  ),
  SidebarFooter: ({ children, className, ...props }: any) => (
    <div data-testid="sidebar-footer" className={className} {...props}>
      {children}
    </div>
  ),
  SidebarHeader: ({ children, className, ...props }: any) => (
    <div data-testid="sidebar-header" className={className} {...props}>
      {children}
    </div>
  ),
  SidebarTrigger: ({ className, ...props }: any) => (
    <button data-testid="sidebar-trigger" className={className} {...props}>
      Toggle Sidebar
    </button>
  ),
  useSidebar: () => mockUseSidebar(),
}))

// Mock the SidebarsContent component
jest.mock('../app-sidebar-content', () => {
  return function MockSidebarsContent() {
    return <div data-testid="sidebars-content">Sidebar Content</div>
  }
})

jest.mock('../app-sidebar-mobile-effects', () => ({
  AppSidebarMobileEffects: () => null,
}))

describe('AppSidebar Component', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseSidebar.mockReturnValue({ isMobile: false })
  })

  describe('desktop', () => {
    it('renders a small logo and the module content, no header nor footer (module tabs and toggle are in the rail)', () => {
      render(<AppSidebar />)

      expect(screen.getByTestId('sidebar')).toBeInTheDocument()
      expect(screen.getByTestId('sidebar-content')).toContainElement(
        screen.getByTestId('sidebars-content')
      )
      expect(screen.queryByTestId('sidebar-header')).not.toBeInTheDocument()
      expect(screen.queryByTestId('sidebar-footer')).not.toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'inbox.string' })
      ).toHaveAttribute('href', '/u/0/INBOX')
      expect(screen.getByTestId('sidebar-logo')).toHaveClass('h-8')
      expect(screen.queryByTestId('sidebar-trigger')).not.toBeInTheDocument()
    })

    it('hides completely when collapsed: the module rail is the collapsed state', () => {
      render(<AppSidebar />)

      expect(screen.getByTestId('sidebar')).toHaveAttribute(
        'data-collapsible',
        'offcanvas'
      )
    })

    it('applies the content classes, without the top spacing kept for mobile', () => {
      render(<AppSidebar />)

      const content = screen.getByTestId('sidebar-content')
      expect(content).toHaveClass(
        'overflow-y-auto',
        'p-0',
        'max-md:mt-1',
        'max-md:pt-1'
      )
      expect(content).not.toHaveClass('mt-1')
      expect(content).not.toHaveClass('pt-1')
    })

    it('applies custom scrollbar styles to the content', () => {
      render(<AppSidebar />)

      const styles = screen.getByTestId('sidebar-content').style
      expect(styles.scrollbarWidth).toBe('thin')
      expect(styles.scrollbarColor).toBe(
        'hsl(var(--sidebar-foreground) / 0.35) transparent'
      )
      expect(styles.scrollbarGutter).toBe('stable')
    })
  })

  describe('mobile', () => {
    beforeEach(() => {
      mockUseSidebar.mockReturnValue({ isMobile: true })
    })

    it('keeps the header (logo and module tabs) and the close button', () => {
      render(<AppSidebar />)

      const sidebar = screen.getByTestId('sidebar')
      const header = screen.getByTestId('sidebar-header')
      const footer = screen.getByTestId('sidebar-footer')
      const trigger = screen.getByTestId('sidebar-trigger')

      expect(sidebar).toContainElement(header)
      expect(header).toHaveClass('flex', 'h-35', 'rounded-br-2xl')
      expect(sidebar).toContainElement(footer)
      expect(footer).toContainElement(trigger)
      expect(trigger.tagName).toBe('BUTTON')
      expect(trigger).toHaveClass('mb-2', 'ml-auto', 'h-10', 'w-15')
      expect(screen.queryByTestId('sidebar-logo')).not.toBeInTheDocument()
    })
  })
})
