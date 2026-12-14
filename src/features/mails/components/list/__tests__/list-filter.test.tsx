import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import React from 'react'
import ListFilter from '../list-filter'

const mockPush = jest.fn()
const mockUsePathname = jest.fn(() => '/en/u/0/INBOX')
const mockUseSearchParams = jest.fn(() => ({
  get: (key: string) => (key === 'filter' ? 'all' : null),
}))
const mockUseAppDispatch = jest.fn(() => jest.fn())
const mockUseAppSelector = jest.fn(() => 'full')
const mockUseIsMobile = jest.fn(() => false)

jest.mock('@/lib/i18n/navigation', () => ({
  usePathname: () => mockUsePathname(),
  useRouter: () => ({ push: mockPush }),
}))

jest.mock('next/navigation', () => ({
  useSearchParams: () => mockUseSearchParams(),
  useParams: () => ({ account: '0', folder: 'INBOX' }),
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockUseAppDispatch(),
  useAppSelector: (fn: (s: any) => unknown) =>
    fn({
      mailLayout: { mode: 'full' },
      mailSearch: { isActive: false, accountId: null, params: null },
    }),
}))

jest.mock('@/hooks/use-mobile', () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

jest.mock('@/components/ui/toggle-group', () => ({
  ToggleGroup: ({ children, onValueChange, value, className }: any) => (
    <div data-testid="toggle-group" data-value={value} className={className}>
      {React.Children.map(children, (child: any) =>
        child?.props?.value
          ? React.cloneElement(child, {
              onClick: () => onValueChange?.(child.props.value),
            })
          : child
      )}
    </div>
  ),
  ToggleGroupItem: ({ children, value, ...props }: any) => (
    <button data-testid={`toggle-${value}`} data-value={value} {...props}>
      {children}
    </button>
  ),
}))

jest.mock('@/features/mails/components/list/list-label-filter', () => ({
  __esModule: true,
  default: () => <div data-testid="list-label-filter" />,
}))

jest.mock('@/components/ui/tooltip', () => ({
  TooltipWrapper: ({ children }: any) => <div>{children}</div>,
}))

describe('ListFilter', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUsePathname.mockReturnValue('/en/u/0/INBOX')
    mockUseSearchParams.mockReturnValue({
      get: (key: string) => (key === 'filter' ? 'all' : null),
    })
  })

  describe('basic rendering', () => {
    it('renders filter toggle group', () => {
      render(<ListFilter />)
      const toggleGroups = screen.getAllByTestId('toggle-group')
      expect(toggleGroups.length).toBeGreaterThan(0)
    })

    it('renders All filter option', () => {
      render(<ListFilter />)
      expect(screen.getByText('filter.all.string')).toBeInTheDocument()
    })

    it('renders Unread, Starred, Attachments options; Read is in the display menu', () => {
      render(<ListFilter />)
      expect(screen.queryByText('filter.read.string')).not.toBeInTheDocument()
      expect(screen.getByText('filter.unread.string')).toBeInTheDocument()
      expect(screen.getByText('filter.flagged.string')).toBeInTheDocument()
      expect(screen.getByText('filter.attachments.string')).toBeInTheDocument()
    })

    it('renders layout toggle when not mobile', () => {
      mockUseIsMobile.mockReturnValue(false)
      render(<ListFilter />)
      const fullToggle = screen.queryByTestId('toggle-full')
      const splitToggle = screen.queryByTestId('toggle-split')
      expect(fullToggle || splitToggle).toBeTruthy()
    })

    it('renders the label filter next to the filter buttons', () => {
      render(<ListFilter />)
      expect(screen.getByTestId('list-label-filter')).toBeInTheDocument()
    })

    it('renders only the layout toggle without the filter buttons', () => {
      mockUseIsMobile.mockReturnValue(false)
      render(<ListFilter showFilters={false} />)
      expect(screen.queryByTestId('list-label-filter')).not.toBeInTheDocument()
      expect(screen.queryByTestId('toggle-read')).not.toBeInTheDocument()
      expect(screen.queryByTestId('toggle-all')).not.toBeInTheDocument()
      expect(screen.getByTestId('toggle-full')).toBeInTheDocument()
    })

    it('applies layoutToggleClassName to the layout toggle only', () => {
      mockUseIsMobile.mockReturnValue(false)
      render(<ListFilter layoutToggleClassName="hidden" />)
      const layoutToggle = screen.getByTestId('toggle-full').parentElement!
      expect(layoutToggle).toHaveClass('hidden')
      expect(
        screen.getByTestId('toggle-unread').parentElement!
      ).not.toHaveClass('hidden')
    })

    it('hides layout toggle on mobile', () => {
      mockUseIsMobile.mockReturnValue(true)
      render(<ListFilter />)
      expect(screen.queryByTestId('toggle-full')).not.toBeInTheDocument()
    })
  })

  describe('accessibility', () => {
    it('filter items have aria-label', () => {
      render(<ListFilter />)
      const allBtn = screen.getByText('filter.all.string')
      expect(allBtn.closest('button') || allBtn).toHaveAttribute(
        'aria-label',
        'filter.all.string'
      )
    })

    it('does not force the unread filter as pressed', () => {
      render(<ListFilter />)
      expect(screen.getByTestId('toggle-unread')).not.toHaveAttribute(
        'aria-pressed',
        'true'
      )
    })
  })
})
