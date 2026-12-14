import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import ListDisplayMenu from '../list-display-menu'

const mockReplace = jest.fn()
const mockDispatch = jest.fn()
const mockSetFilter = jest.fn()
let mockSearch = ''
let mockFilter = 'all'
let mockState = { mailLayout: { mode: 'full', density: 'comfortable' } }

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => '/en/u/0/INBOX',
  useSearchParams: () => new URLSearchParams(mockSearch),
}))

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (fn: (s: unknown) => unknown) => fn(mockState),
}))

jest.mock('@/features/mails/hooks/use-mail-list-status-filter', () => ({
  useMailListStatusFilter: () => ({
    value: mockFilter,
    setValue: mockSetFilter,
  }),
}))

// Flat menu: every item rendered, radio groups forward their value.
jest.mock('@/components/ui/dropdown-menu', () => {
  const React = jest.requireActual('react')
  const Ctx = React.createContext(() => {})
  return {
    DropdownMenu: ({ children }: any) => <div>{children}</div>,
    DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
    DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
    DropdownMenuLabel: ({ children }: any) => <div>{children}</div>,
    DropdownMenuSeparator: () => <hr />,
    DropdownMenuRadioGroup: ({ children, value, onValueChange }: any) => (
      <Ctx.Provider value={onValueChange}>
        <div data-testid="radio-group" data-value={value}>
          {children}
        </div>
      </Ctx.Provider>
    ),
    DropdownMenuRadioItem: ({ children, value }: any) => {
      const onValueChange = React.useContext(Ctx)
      return (
        <button type="button" onClick={() => onValueChange(value)}>
          {children}
        </button>
      )
    },
    DropdownMenuCheckboxItem: ({ children, checked, onCheckedChange }: any) => (
      <button
        type="button"
        role="menuitemcheckbox"
        aria-checked={checked}
        onClick={() => onCheckedChange(!checked)}
      >
        {children}
      </button>
    ),
  }
})

describe('ListDisplayMenu', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSearch = ''
    mockFilter = 'all'
    mockState = { mailLayout: { mode: 'full', density: 'comfortable' } }
  })

  it('has an accessible trigger and keeps its label hideable', () => {
    render(<ListDisplayMenu labelClassName="hidden" />)
    const trigger = screen.getByRole('button', { name: 'display.label.string' })
    expect(trigger).toBeInTheDocument()
    expect(screen.getAllByText('display.label.string')[0]).toHaveClass('hidden')
  })

  it('shows the current sort, the default one when the URL has none', () => {
    render(<ListDisplayMenu />)
    expect(screen.getAllByTestId('radio-group')[0]).toHaveAttribute(
      'data-value',
      't_asc'
    )
  })

  it('sets the sort in the URL, and removes it for the default', () => {
    mockSearch = 'page=2&sort=s_desc'
    render(<ListDisplayMenu />)
    fireEvent.click(screen.getByText('sort.size.ascending.string'))
    expect(mockReplace).toHaveBeenLastCalledWith(
      '/en/u/0/INBOX?page=2&sort=s_asc'
    )
    fireEvent.click(screen.getByText('sort.date.ascending.string'))
    expect(mockReplace).toHaveBeenLastCalledWith('/en/u/0/INBOX?page=2')
  })

  it('changes the density', () => {
    render(<ListDisplayMenu />)
    expect(screen.queryByText('layout.split.string')).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('display.density.compact.string'))
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'mailLayout/setMailDensity',
        payload: 'compact',
      })
    )
  })

  it('toggles the "read messages only" filter', () => {
    const { unmount } = render(<ListDisplayMenu />)
    const item = screen.getByRole('menuitemcheckbox')
    expect(item).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(item)
    expect(mockSetFilter).toHaveBeenCalledWith('read')
    unmount()

    mockFilter = 'read'
    render(<ListDisplayMenu />)
    fireEvent.click(screen.getByRole('menuitemcheckbox'))
    expect(mockSetFilter).toHaveBeenLastCalledWith('all')
  })
})
