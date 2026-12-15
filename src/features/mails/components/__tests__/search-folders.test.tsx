import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const mockFolders = [
  {
    name: 'INBOX',
    path: 'INBOX',
    type: 'INBOX' as const,
    unseen_count: 0,
    messages: 1,
    flags: [],
    delimiter: '/',
    readOnly: false,
    selectable: true,
    subfolders: [
      {
        name: 'Work',
        path: 'INBOX/Work',
        type: 'NORMAL' as const,
        unseen_count: 0,
        messages: 0,
        flags: [],
        delimiter: '/',
        readOnly: false,
        selectable: true,
      },
    ],
  },
  {
    name: 'Archive',
    path: 'Archive',
    type: 'NORMAL' as const,
    unseen_count: 0,
    messages: 0,
    flags: [],
    delimiter: '/',
    readOnly: false,
    selectable: true,
  },
]

jest.mock('@/features/mails/store/mails-api', () => ({
  useGetFoldersQuery: jest.fn(() => ({ data: mockFolders })),
}))

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))

jest.mock('react-virtualized', () => ({
  AutoSizer: ({
    children,
  }: {
    children: (size: { height: number; width: number }) => React.ReactNode
  }) => children({ height: 384, width: 288 }),
  List: ({
    rowCount,
    rowRenderer,
  }: {
    rowCount: number
    rowRenderer: (args: {
      index: number
      key: string
      style: object
    }) => React.ReactNode
  }) => (
    <div data-testid="virtual-list">
      {Array.from({ length: rowCount }, (_, index) =>
        rowRenderer({ index, key: String(index), style: {} })
      )}
    </div>
  ),
}))

jest.mock('@/components/ui/app-icon', () => ({
  AppIcon: () => <span data-testid="folder-icon" />,
}))

import SearchFolders from '../search-folders'

describe('SearchFolders', () => {
  it('shows "All folders" on the trigger button for the "all" scope', () => {
    render(<SearchFolders value="all" onValueChange={jest.fn()} />)
    expect(
      screen.getByRole('button', { name: 'search.folders_all.string' })
    ).toBeInTheDocument()
  })

  it('shows the selected folder name on the trigger button', () => {
    render(<SearchFolders value="INBOX/Work" onValueChange={jest.fn()} />)
    expect(screen.getByRole('button', { name: 'Work' })).toBeInTheDocument()
  })

  it('shows a special folder under its translated name', () => {
    render(<SearchFolders value="INBOX" onValueChange={jest.fn()} />)
    expect(
      screen.getByRole('button', { name: 'folders.inbox.string' })
    ).toBeInTheDocument()
  })

  it('calls onValueChange with "all" when "All folders" is picked', async () => {
    const user = userEvent.setup()
    const onValueChange = jest.fn()
    render(<SearchFolders value="INBOX" onValueChange={onValueChange} />)

    await user.click(
      screen.getByRole('button', { name: 'folders.inbox.string' })
    )
    await user.click(screen.getByText('search.folders_all.string'))

    expect(onValueChange).toHaveBeenCalledWith('all')
  })

  it('filters folder list when typing in search input', async () => {
    const user = userEvent.setup()
    render(<SearchFolders value="all" onValueChange={jest.fn()} />)

    await user.click(
      screen.getByRole('button', { name: 'search.folders_all.string' })
    )
    await user.type(
      screen.getByPlaceholderText('search.folders_filter.string'),
      'Work'
    )

    expect(screen.getByText('Work')).toBeInTheDocument()
    // The parent stays listed, under its translated name.
    expect(screen.getByText('folders.inbox.string')).toBeInTheDocument()
    expect(screen.queryByText('Archive')).not.toBeInTheDocument()
  })

  it('finds a special folder by its translated name', async () => {
    const user = userEvent.setup()
    render(<SearchFolders value="all" onValueChange={jest.fn()} />)

    await user.click(
      screen.getByRole('button', { name: 'search.folders_all.string' })
    )
    await user.type(
      screen.getByPlaceholderText('search.folders_filter.string'),
      'folders.inbox'
    )

    expect(screen.getByText('folders.inbox.string')).toBeInTheDocument()
    expect(screen.queryByText('Archive')).not.toBeInTheDocument()
  })

  it('calls onValueChange with the folder path when a folder is picked', async () => {
    const user = userEvent.setup()
    const onValueChange = jest.fn()
    render(<SearchFolders value="all" onValueChange={onValueChange} />)

    await user.click(
      screen.getByRole('button', { name: 'search.folders_all.string' })
    )
    await user.click(screen.getByText('Archive'))

    expect(onValueChange).toHaveBeenCalledWith('Archive')
  })

  it('says when no folder matches the filter', async () => {
    const user = userEvent.setup()
    render(<SearchFolders value="all" onValueChange={jest.fn()} />)

    await user.click(
      screen.getByRole('button', { name: 'search.folders_all.string' })
    )
    await user.type(
      screen.getByPlaceholderText('search.folders_filter.string'),
      'nothing-like-this'
    )

    expect(screen.getByText('search.folders_empty.string')).toBeInTheDocument()
  })

  it('indents subfolders from the same base as top-level folders', async () => {
    const user = userEvent.setup()
    render(<SearchFolders value="all" onValueChange={jest.fn()} />)

    await user.click(
      screen.getByRole('button', { name: 'search.folders_all.string' })
    )

    const row = (name: string) => screen.getByText(name).closest('[role]')
    expect(row('folders.inbox.string')).toHaveStyle({ paddingLeft: '8px' })
    expect(row('Work')).toHaveStyle({ paddingLeft: '24px' })
  })
})
