import { clearMailSearch } from '@/features/mails/store/mail-search-slice'
import { fireEvent, render, screen } from '@testing-library/react'
import SidebarLabels, { labelSearchLabels } from '../sidebar-labels'

const mockPush = jest.fn()
const mockDispatch = jest.fn()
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
  useAppDispatch: () => mockDispatch,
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

  it('folds a long list, keeping the checked labels shown', () => {
    mockUseGetUserPreferencesQuery.mockReturnValue(
      preferences(
        Array.from({ length: 9 }, (_, index) => ({
          name: `Label ${index + 1}`,
          color: '#f00',
          is_default: false,
        }))
      )
    )
    mockUseParams.mockReturnValue({ account: '0', folder: 'advanced-search' })
    mockMailSearch = {
      isActive: true,
      accountId: '0',
      params: { labels: ['Label 8'] },
    }
    render(<SidebarLabels />)
    const shown = () =>
      screen
        .getAllByRole('button', { name: /^Label \d/ })
        .map((button) => button.textContent)
    expect(shown()).toEqual([
      'Label 1',
      'Label 2',
      'Label 3',
      'Label 4',
      'Label 5',
      'Label 8',
    ])

    fireEvent.click(
      screen.getByRole('button', {
        name: 'COMMONS.sidebar.labels.show_more.string',
      })
    )
    expect(shown()).toHaveLength(9)
  })

  it('links to the label settings', () => {
    render(<SidebarLabels />)

    expect(
      screen.getByRole('link', {
        name: 'MAILS_COMMONS.folders.labels.manage.string',
      })
    ).toHaveAttribute('href', expect.stringContaining('#labels'))
  })

  const openLabelSearch = (params: Record<string, unknown>) => {
    mockUseParams.mockReturnValue({ account: '0', folder: 'advanced-search' })
    mockMailSearch = { isActive: true, accountId: '0', params }
  }

  it('checks the labels of the open label search', () => {
    openLabelSearch({ labels: ['project x'], folders: ['all'] })
    render(<SidebarLabels />)

    expect(screen.getByRole('button', { name: 'Project X' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    expect(
      screen.getByRole('button', {
        name: 'US_MAIL_CATEGORY_LABELS.labels.$label1',
      })
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('adds a label to the search, any of the labels matching', () => {
    openLabelSearch({ labels: ['$label1'] })
    render(<SidebarLabels />)

    fireEvent.click(screen.getByRole('button', { name: 'Project X' }))
    expect(mockPush).toHaveBeenCalledWith(
      '/u/0/advanced-search?labels=%24label1%2CProject+X&labels_operator=OR'
    )
  })

  it('removes a checked label from the search', () => {
    openLabelSearch({
      labels: ['$label1', 'Project X'],
      labels_operator: 'OR',
    })
    render(<SidebarLabels />)

    fireEvent.click(screen.getByRole('button', { name: 'Project X' }))
    expect(mockPush).toHaveBeenCalledWith(
      '/u/0/advanced-search?labels=%24label1'
    )
  })

  it('goes back to the inbox when the last label is unchecked', () => {
    openLabelSearch({ labels: ['Project X'] })
    render(<SidebarLabels />)

    fireEvent.click(screen.getByRole('button', { name: 'Project X' }))
    expect(mockDispatch).toHaveBeenCalledWith(clearMailSearch())
    expect(mockPush).toHaveBeenCalledWith('/u/0/INBOX')
  })

  it('clears the checked labels instead of linking to the settings', () => {
    openLabelSearch({ labels: ['Project X'] })
    render(<SidebarLabels />)

    expect(
      screen.queryByRole('link', {
        name: 'MAILS_COMMONS.folders.labels.manage.string',
      })
    ).not.toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', {
        name: 'MAILS_COMMONS.folders.labels.clear.string',
      })
    )
    expect(mockPush).toHaveBeenCalledWith('/u/0/INBOX')
  })

  it('checks no label outside the search route', () => {
    mockMailSearch = {
      isActive: true,
      accountId: '0',
      params: { labels: ['Project X'] },
    }
    render(<SidebarLabels />)

    expect(screen.getByRole('button', { name: 'Project X' })).toHaveAttribute(
      'aria-pressed',
      'false'
    )
  })
})

describe('labelSearchLabels', () => {
  it('gives the labels of a search of labels only, in every folder', () => {
    expect(labelSearchLabels({ labels: ['Work'] })).toEqual(['Work'])
    expect(labelSearchLabels({ labels: ['Work'], folders: ['all'] })).toEqual([
      'Work',
    ])
    expect(
      labelSearchLabels({ labels: ['Work', 'Home'], labels_operator: 'OR' })
    ).toEqual(['Work', 'Home'])
    // Labels alone: a global OR means the same (older shared links).
    expect(
      labelSearchLabels({ labels: ['Work', 'Home'], operator: 'OR' })
    ).toEqual(['Work', 'Home'])
  })

  it('gives no label for another search', () => {
    expect(labelSearchLabels({ labels: ['Work'], text: 'invoice' })).toEqual([])
    expect(labelSearchLabels({ labels: ['Work'], folders: ['INBOX'] })).toEqual(
      []
    )
    // Every label required (AND): not the sidebar search.
    expect(labelSearchLabels({ labels: ['Work', 'Home'] })).toEqual([])
    expect(labelSearchLabels({})).toEqual([])
    expect(labelSearchLabels(null)).toEqual([])
  })
})
