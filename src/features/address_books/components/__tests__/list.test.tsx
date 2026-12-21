import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AddressBookList from '../list'

// filepath: src/features/address_books/components/list.test.tsx

let mockLabelFilter: string[] = []

jest.mock('../list-item', () => ({
  __esModule: true,
  default: jest.fn(({ data, isSelected, onHandleCheckboxClick }) => (
    <div
      data-testid="list-item"
      onClick={() =>
        onHandleCheckboxClick({ stopPropagation: jest.fn() }, data)
      }
    >
      {data.firstName} {data.lastName} {isSelected ? '(Selected)' : ''}
    </div>
  )),
}))

jest.mock('@/components/dnd/draggable', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}))

jest.mock('../address-book-empty-state', () => ({
  __esModule: true,
  default: ({ variant }: { variant: string }) => (
    <div
      data-testid={
        variant === 'search'
          ? 'address-book-search-empty'
          : 'address-book-empty-state'
      }
    />
  ),
}))

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key, params) => {
    if (key === 'contacts_number.string')
      return `${params?.number || 0} contacts`
    if (key === 'no_items.string') return 'No items available'
    if (key === 'filters.name.string') return 'Filter by name'
    return key
  }),
}))

jest.mock('next/navigation', () => ({
  useParams: () => ({ book_id: 'work' }),
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => jest.fn(),
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector({
      addressBooksUi: {
        searchQuery: '',
        sortOrder: 'asc',
        sortBy: 'display_name',
        labelFilter: mockLabelFilter,
      },
    }),
}))

jest.mock('../../store/address-books-api', () => ({
  useDeleteVCardFromAddressBookMutation: () => [
    jest.fn().mockReturnValue({ unwrap: jest.fn() }),
    { isLoading: false },
  ],
  useGetAddressBooksQuery: () => ({ data: undefined }),
}))

const mockPermissions = {
  current: { canView: true, canCreate: true, canEdit: true, canErase: true },
}

jest.mock('../../hooks/use-contact-label-options', () => ({
  useContactLabelOptions: () => ({
    labels: [],
    isFetching: false,
    isLoaded: true,
  }),
}))

jest.mock('../../hooks/use-retain-contact-label-filter', () => ({
  useRetainContactLabelFilter: jest.fn(),
}))

jest.mock('../../hooks/use-active-address-book', () => ({
  useActiveAddressBookWritable: () => ({
    writable: true,
    permissions: mockPermissions.current,
    book: { id: 'work', name: 'Personal contacts', default: true },
    bookId: 'work',
  }),
}))

import { VCard } from '../../address-books-types'

describe('AddressBookList Component', () => {
  beforeEach(() => {
    mockPermissions.current = {
      canView: true,
      canCreate: true,
      canEdit: true,
      canErase: true,
    }
  })

  const mockItems: VCard[] = [
    {
      id: '1',
      version: '4.0',
      firstName: 'John',
      lastName: 'Doe',
      middleName: '',
      prefix: '',
      suffix: '',
      nickname: '',
      title: '',
      organization: '',
      department: '',
      jobTitle: '',
      note: '',
      categories: [],
      urls: [],
      photos: [],
      emails: [],
      phoneNumbers: [],
      addresses: [],
      impp: [],
      geo: '',
      birthday: '',
      anniversary: '',
      sound: '',
      uid: '',
      key: '',
    },
    {
      id: '2',
      version: '4.0',
      firstName: 'Jane',
      lastName: 'Smith',
      middleName: '',
      prefix: '',
      suffix: '',
      nickname: '',
      title: '',
      organization: '',
      department: '',
      jobTitle: '',
      note: '',
      categories: [],
      urls: [],
      photos: [],
      emails: [],
      phoneNumbers: [],
      addresses: [],
      impp: [],
      geo: '',
      birthday: '',
      anniversary: '',
      sound: '',
      uid: '',
      key: '',
    },
  ]

  it('titles the list with the translated default book name', () => {
    render(<AddressBookList items={mockItems} />)
    expect(screen.getByTestId('address-book-title')).toHaveTextContent(
      'default_book_name.string'
    )
    expect(screen.getByTestId('address-book-count')).toHaveTextContent(
      '2 contacts'
    )
  })

  it('groups sort and order in the display menu', async () => {
    const user = userEvent.setup()
    render(<AddressBookList items={mockItems} serverSide />)

    await user.click(screen.getByTestId('address-book-display-menu'))

    expect(
      screen.getByRole('menuitemradio', {
        name: 'filters.sort_options.display_name.string',
      })
    ).toHaveAttribute('aria-checked', 'true')
    expect(
      screen.getByRole('menuitemradio', { name: 'filters.ascending.string' })
    ).toHaveAttribute('aria-checked', 'true')
  })

  it('renders empty state when items array is empty', () => {
    render(<AddressBookList items={[]} />)
    expect(screen.getByTestId('address-book-empty-state')).toBeInTheDocument()
  })

  it('says no contact has the checked labels instead of the empty book state', () => {
    mockLabelFilter = ['CONTACT_FRIEND']
    try {
      render(<AddressBookList items={[]} />)
      expect(screen.getByText('labels_filter_empty.string')).toBeInTheDocument()
      expect(
        screen.queryByTestId('address-book-empty-state')
      ).not.toBeInTheDocument()
    } finally {
      mockLabelFilter = []
    }
  })

  it('invites to create a first list in a book with contacts only', () => {
    render(<AddressBookList items={mockItems} serverSide contactTotal={2} />)
    expect(screen.getByText('lists_empty.string')).toBeInTheDocument()
  })

  it('offers neither the empty lists hint nor a new list while a label filter hides the lists', () => {
    mockLabelFilter = ['CONTACT_FRIEND']
    try {
      render(<AddressBookList items={mockItems} serverSide contactTotal={2} />)
      expect(screen.queryByText('lists_empty.string')).not.toBeInTheDocument()
      // No new list action either while the lists are hidden.
      expect(
        screen.queryByRole('button', { name: 'new_list.string' })
      ).not.toBeInTheDocument()
    } finally {
      mockLabelFilter = []
    }
  })

  it('renders the list of items when items are provided', () => {
    render(<AddressBookList items={mockItems} />)
    const listItems = screen.getAllByTestId('list-item')
    expect(listItems).toHaveLength(mockItems.length)
    expect(listItems[0]).toHaveTextContent('John Doe')
    expect(listItems[1]).toHaveTextContent('Jane Smith')
  })

  it('updates selectedItems state when a checkbox is clicked', () => {
    const { getAllByTestId } = render(<AddressBookList items={mockItems} />)
    const listItems = getAllByTestId('list-item')

    // Simulate clicking the first item
    fireEvent.click(listItems[0])
    expect(listItems[0]).toHaveTextContent('(Selected)')

    // Simulate clicking the first item again to deselect
    fireEvent.click(listItems[0])
    expect(listItems[0]).not.toHaveTextContent('(Selected)')
  })

  it('scrolls inside the contact list', () => {
    render(<AddressBookList items={mockItems} />)
    expect(screen.getByTestId('address-book-list-scroll')).toHaveClass(
      'overflow-y-auto'
    )
  })

  it('renders the correct number of contacts', () => {
    render(<AddressBookList items={mockItems} />)
    expect(screen.getByText('2 contacts')).toBeInTheDocument()
  })

  describe('permissions', () => {
    const selectAll = () => {
      screen
        .getAllByTestId('list-item')
        .forEach((item) => fireEvent.click(item))
    }

    it('offers bulk delete and list creation with all rights', () => {
      render(<AddressBookList items={mockItems} />)
      selectAll()
      expect(
        screen.getByLabelText('delete_selected.string')
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'create_list.string' })
      ).toBeEnabled()
    })

    it('shows a new list action before any selection', () => {
      render(<AddressBookList items={mockItems} />)
      expect(
        screen.getByRole('button', { name: 'new_list.string' })
      ).toBeInTheDocument()
    })

    it('keeps create list visible until two contacts are selected', () => {
      render(<AddressBookList items={mockItems} />)
      fireEvent.click(screen.getAllByTestId('list-item')[0])
      expect(
        screen.getByRole('button', { name: 'create_list.string' })
      ).toBeDisabled()
      expect(screen.getByText('create_list_hint.string')).toBeInTheDocument()
    })

    it('hides bulk delete without the erase right', () => {
      mockPermissions.current = {
        canView: true,
        canCreate: true,
        canEdit: false,
        canErase: false,
      }
      render(<AddressBookList items={mockItems} />)
      selectAll()
      expect(
        screen.queryByLabelText('delete_selected.string')
      ).not.toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'create_list.string' })
      ).toBeEnabled()
    })

    it('hides list creation without the create right', () => {
      mockPermissions.current = {
        canView: true,
        canCreate: false,
        canEdit: false,
        canErase: true,
      }
      render(<AddressBookList items={mockItems} />)
      selectAll()
      expect(
        screen.getByLabelText('delete_selected.string')
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'create_list.string' })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'new_list.string' })
      ).not.toBeInTheDocument()
    })

    it('ignores selection when the user can neither create nor erase', () => {
      mockPermissions.current = {
        canView: true,
        canCreate: false,
        canEdit: true,
        canErase: false,
      }
      render(<AddressBookList items={mockItems} />)
      fireEvent.click(screen.getAllByTestId('list-item')[0])
      expect(screen.getAllByTestId('list-item')[0]).not.toHaveTextContent(
        '(Selected)'
      )
      expect(
        screen.queryByLabelText('delete_selected.string')
      ).not.toBeInTheDocument()
    })
  })
})
