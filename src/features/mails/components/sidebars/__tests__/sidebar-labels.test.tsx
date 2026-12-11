import { fireEvent, render, screen } from '@testing-library/react'
import SidebarLabels, { isLabelSearch } from '../sidebar-labels'

const mockPush = jest.fn()
const mockUseParams = jest.fn()
const mockUseGetUserPreferencesQuery = jest.fn()
let mockMailSearch: {
  isActive: boolean
  accountId: string | null
  params: Record<string, unknown> | null
} = { isActive: false, accountId: null, params: null }

jest.mock('next-intl', () => ({
  useTranslations: (namespace: string) => (key: string) =>
    `${namespace}.${key}`,
}))

jest.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
}))

jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  Link: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector({ mailSearch: mockMailSearch }),
}))

jest.mock('@/features/user-settings/store/user-preferences-api', () => ({
  useGetUserPreferencesQuery: () => mockUseGetUserPreferencesQuery(),
}))

jest.mock('@/components/ui/sidebar', () => ({
  SidebarGroupLabel: ({ children, ...props }: any) => (
    <div {...props}>{children}</div>
  ),
  SidebarMenu: ({ children }: any) => <ul>{children}</ul>,
  SidebarMenuItem: ({ children }: any) => <li>{children}</li>,
  SidebarMenuButton: ({ children, isActive, ...props }: any) => (
    <button type="button" data-active={isActive} {...props}>
      {children}
    </button>
  ),
}))

const categories = [
  { name: '$label1', color: '#f00', is_default: true },
  { name: 'Project X', color: '', is_default: false },
]

const preferences = (list: typeof categories) => ({
  data: {
    data: {
      USER_MAIL_CATEGORY_SETTINGS: { SOGO_U_MAIL_CATEGORIES: list },
    },
  },
})

describe('SidebarLabels', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseParams.mockReturnValue({ account: '0', folder: 'INBOX' })
    mockUseGetUserPreferencesQuery.mockReturnValue(preferences(categories))
    mockMailSearch = { isActive: false, accountId: null, params: null }
  })

  it('renders nothing without labels', () => {
    mockUseGetUserPreferencesQuery.mockReturnValue(preferences([]))
    const { container } = render(<SidebarLabels />)
    expect(container).toBeEmptyDOMElement()
  })

  it('lists the labels under a heading, default ones translated', () => {
    render(<SidebarLabels />)

    expect(
      screen.getByRole('region', {
        name: 'MAILS_COMMONS.folders.labels.title.string',
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'US_MAIL_CATEGORY_LABELS.labels.$label1',
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Project X' })
    ).toBeInTheDocument()
  })

  it('shows each label color, the theme color when it has none', () => {
    render(<SidebarLabels />)

    const dots = screen.getAllByTestId('sidebar-label-dot')
    expect(dots[0]).toHaveStyle({ backgroundColor: '#f00' })
    expect(dots[1].getAttribute('style')).toContain('var(--primary)')
  })

  it('searches the label in every folder of the current account', () => {
    mockUseParams.mockReturnValue({ account: '2', folder: 'Trash' })
    render(<SidebarLabels />)

    fireEvent.click(screen.getByRole('button', { name: 'Project X' }))
    expect(mockPush).toHaveBeenCalledWith(
      '/u/2/advanced-search?labels=Project+X'
    )
  })

  it('links to the label settings', () => {
    render(<SidebarLabels />)

    expect(
      screen.getByRole('link', {
        name: 'MAILS_COMMONS.folders.labels.manage.string',
      })
    ).toHaveAttribute('href', expect.stringContaining('#labels'))
  })

  it('marks the label whose search is open as the current place', () => {
    mockUseParams.mockReturnValue({ account: '0', folder: 'advanced-search' })
    mockMailSearch = {
      isActive: true,
      accountId: '0',
      params: { labels: ['project x'], folders: ['all'] },
    }
    render(<SidebarLabels />)

    expect(screen.getByRole('button', { name: 'Project X' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    expect(
      screen.getByRole('button', {
        name: 'US_MAIL_CATEGORY_LABELS.labels.$label1',
      })
    ).not.toHaveAttribute('aria-current')
  })

  it('does not mark a label outside the search route', () => {
    mockMailSearch = {
      isActive: true,
      accountId: '0',
      params: { labels: ['Project X'] },
    }
    render(<SidebarLabels />)

    expect(
      screen.getByRole('button', { name: 'Project X' })
    ).not.toHaveAttribute('aria-current')
  })
})

describe('isLabelSearch', () => {
  it('matches the search of that label alone, in every folder', () => {
    expect(isLabelSearch({ labels: ['Work'] }, 'work')).toBe(true)
    expect(isLabelSearch({ labels: ['Work'], folders: ['all'] }, 'Work')).toBe(
      true
    )
  })

  it('does not match a search with other criteria or labels', () => {
    expect(isLabelSearch({ labels: ['Work'], text: 'invoice' }, 'Work')).toBe(
      false
    )
    expect(
      isLabelSearch({ labels: ['Work'], folders: ['INBOX'] }, 'Work')
    ).toBe(false)
    expect(isLabelSearch({ labels: ['Work', 'Home'] }, 'Work')).toBe(false)
    expect(isLabelSearch(null, 'Work')).toBe(false)
  })
})
