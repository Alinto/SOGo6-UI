import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import SharedSubscribeDialog from '../shared-subscribe-dialog'
import type {
  SharedSubscribeItem,
  SharedSubscribeLabels,
  SharedSubscribeUser,
  SharedSubscribeUsersResult,
} from '../types'

jest.mock('@/components/ui/sidebar', () => {
  const ReactActual = jest.requireActual<typeof import('react')>('react')
  return {
    SidebarGroupAction: ReactActual.forwardRef<
      HTMLButtonElement,
      React.ButtonHTMLAttributes<HTMLButtonElement>
    >(function MockSidebarGroupAction(props, ref) {
      return <button ref={ref} type="button" {...props} />
    }),
  }
})

const LABELS: SharedSubscribeLabels = {
  addTitle: 'Add shared',
  description: 'Search someone',
  searchLabel: 'Search for a person',
  searchPlaceholder: 'Name…',
  searchHint: (minLength) => `Type ${minLength} characters`,
  loading: 'Searching',
  error: 'Search error',
  empty: 'No one found',
  subscribe: 'Subscribe',
  subscribed: 'Subscribed',
  ownerItemsLoading: 'Loading items',
  ownerItemsError: 'Items error',
  ownerItemsEmpty: 'No items',
}

const OWNER_1 = 'sogo-tests1'
const OWNER_2 = 'sogo-tests2@example.org'

const USERS: SharedSubscribeUser[] = [
  { owner: OWNER_1, email: 'sogo-tests1@example.org', name: 'Sogo test1' },
  { owner: OWNER_2, email: 'sogo-tests2@example.org', name: 'Sogo test2' },
]

const ITEMS_BY_OWNER: Record<string, SharedSubscribeItem[]> = {
  [OWNER_1]: [
    { key: 'item-1', name: 'Item 1', subscribed: true },
    { key: 'item-2', name: 'Item 2', subscribed: false },
  ],
  [OWNER_2]: [{ key: 'item-3', name: 'Item 3', subscribed: false }],
}

const MIN_LENGTH = 2

const mockUseUsers = jest.fn()
const mockUseOwnerItems = jest.fn()
const mockOnSubscribe = jest.fn()

/** Answers `users` once the search is long enough, like the directory search. */
const mockUsers = (
  users: SharedSubscribeUser[] = USERS,
  overrides: Partial<SharedSubscribeUsersResult> = {}
) => {
  mockUseUsers.mockImplementation(
    (search: string, skip: boolean): SharedSubscribeUsersResult => {
      const enabled = !skip && search.length >= MIN_LENGTH
      return {
        users: enabled ? users : [],
        isFetching: false,
        isError: false,
        minLength: MIN_LENGTH,
        ...(enabled ? overrides : {}),
      }
    }
  )
}

const renderDialog = () =>
  render(
    <SharedSubscribeDialog
      labels={LABELS}
      useUsers={mockUseUsers}
      useOwnerItems={mockUseOwnerItems}
      onSubscribe={mockOnSubscribe}
      renderItemIcon={(item) => <span data-testid={`icon-${item.key}`} />}
    />
  )

/** Opens the dialog and, unless `search` is empty, searches for it. */
const openDialog = async (search = 'sogo') => {
  const user = userEvent.setup()
  renderDialog()
  await user.click(screen.getByRole('button', { name: 'Add shared' }))
  if (search) {
    await user.type(screen.getByLabelText('Search for a person'), search)
  }
  if (search.trim().length >= MIN_LENGTH) {
    await waitFor(() =>
      expect(mockUseUsers).toHaveBeenLastCalledWith(search.trim(), false)
    )
  }
  return user
}

describe('SharedSubscribeDialog', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockOnSubscribe.mockResolvedValue(undefined)
    mockUsers()
    mockUseOwnerItems.mockImplementation((owner: string) => ({
      items: ITEMS_BY_OWNER[owner],
      isError: false,
    }))
  })

  describe('people search', () => {
    it('does not search while the dialog is closed', () => {
      renderDialog()

      expect(mockUseUsers).toHaveBeenCalled()
      for (const [, skip] of mockUseUsers.mock.calls) {
        expect(skip).toBe(true)
      }
    })

    it('asks for enough characters before searching', async () => {
      await openDialog('s')

      expect(screen.getByText('Type 2 characters')).toBeInTheDocument()
      expect(screen.queryByText('Sogo test1')).not.toBeInTheDocument()
    })

    it('searches the directory with the trimmed text', async () => {
      await openDialog('  sogo ')

      await waitFor(() =>
        expect(mockUseUsers).toHaveBeenLastCalledWith('sogo', false)
      )
    })

    it('shows each person with the name and the email', async () => {
      await openDialog()

      expect(screen.getByText('Sogo test1')).toBeInTheDocument()
      expect(screen.getByText('sogo-tests1@example.org')).toBeInTheDocument()
    })

    it('shows the email alone when the person has no name', async () => {
      mockUsers([{ owner: OWNER_2, email: 'sogo-tests2@example.org' }])
      await openDialog()

      expect(screen.getAllByText('sogo-tests2@example.org')).toHaveLength(1)
    })

    it('shows a loading state before the first results', async () => {
      mockUsers([], { isFetching: true })
      await openDialog()

      expect(
        screen.getByRole('status', { name: 'Searching' })
      ).toBeInTheDocument()
    })

    it('shows an error when the search fails', async () => {
      mockUsers([], { isError: true })
      await openDialog()

      expect(screen.getByRole('alert')).toHaveTextContent('Search error')
    })

    it('tells when nobody matches', async () => {
      mockUsers([])
      await openDialog()

      expect(screen.getByText('No one found')).toBeInTheDocument()
    })

    it('starts again from an empty search when reopened', async () => {
      const user = await openDialog()
      await user.keyboard('{Escape}')
      await user.click(screen.getByRole('button', { name: 'Add shared' }))

      expect(screen.getByLabelText('Search for a person')).toHaveValue('')
      expect(screen.getByText('Type 2 characters')).toBeInTheDocument()
    })
  })

  describe('owner items', () => {
    it('loads the items of a user only once the user is expanded', async () => {
      const user = await openDialog()
      const ownerButton = screen.getByRole('button', { name: /Sogo test1/ })

      expect(ownerButton).toHaveAttribute('aria-expanded', 'false')
      expect(mockUseOwnerItems).not.toHaveBeenCalled()

      await user.click(ownerButton)

      expect(ownerButton).toHaveAttribute('aria-expanded', 'true')
      expect(mockUseOwnerItems).toHaveBeenCalledWith(OWNER_1)
      expect(mockUseOwnerItems).not.toHaveBeenCalledWith(OWNER_2)
      expect(screen.getByText('Item 1')).toBeInTheDocument()
      expect(screen.getByTestId('icon-item-1')).toBeInTheDocument()
      expect(screen.queryByText('Item 3')).not.toBeInTheDocument()

      await user.click(ownerButton)

      expect(ownerButton).toHaveAttribute('aria-expanded', 'false')
      expect(screen.queryByText('Item 1')).not.toBeInTheDocument()
    })

    it('shows a disabled button for items already subscribed', async () => {
      const user = await openDialog()
      await user.click(screen.getByRole('button', { name: /Sogo test1/ }))

      expect(screen.getByRole('button', { name: 'Subscribed' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Subscribe' })).toBeEnabled()
    })

    it('subscribes to the clicked item and blocks the other buttons meanwhile', async () => {
      let resolveSubscribe: () => void = () => undefined
      mockOnSubscribe.mockReturnValue(
        new Promise<void>((resolve) => {
          resolveSubscribe = resolve
        })
      )
      const user = await openDialog()
      await user.click(screen.getByRole('button', { name: /Sogo test1/ }))
      await user.click(screen.getByRole('button', { name: /Sogo test2/ }))
      const [first, second] = screen.getAllByRole('button', {
        name: 'Subscribe',
      })

      await user.click(first)

      expect(mockOnSubscribe).toHaveBeenCalledWith('item-2')
      expect(first).toHaveAttribute('aria-busy', 'true')
      expect(second).toBeDisabled()

      resolveSubscribe()
      await waitFor(() => expect(second).toBeEnabled())
    })

    it('shows the loading and error states of the items', async () => {
      mockUseOwnerItems.mockImplementation((owner: string) =>
        owner === OWNER_1
          ? { items: undefined, isError: false }
          : { items: undefined, isError: true }
      )
      const user = await openDialog()
      await user.click(screen.getByRole('button', { name: /Sogo test1/ }))
      await user.click(screen.getByRole('button', { name: /Sogo test2/ }))

      expect(
        screen.getByRole('status', { name: 'Loading items' })
      ).toBeInTheDocument()
      expect(screen.getByRole('alert')).toHaveTextContent('Items error')
    })

    it('tells when a user shares no items', async () => {
      mockUseOwnerItems.mockReturnValue({ items: [], isError: false })
      const user = await openDialog()
      await user.click(screen.getByRole('button', { name: /Sogo test1/ }))

      expect(screen.getByText('No items')).toBeInTheDocument()
    })
  })
})
