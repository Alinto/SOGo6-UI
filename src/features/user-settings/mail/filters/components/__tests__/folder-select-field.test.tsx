import { useGetFoldersQuery } from '@/features/mails/store/mails-api'
import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/features/mails/store/mails-api', () => ({
  useGetFoldersQuery: jest.fn(),
}))

jest.mock('@/features/mails/components/utils', () => ({
  iconSelectorByType: () => 'inbox',
}))

jest.mock('@/components/ui/app-icon', () => ({
  AppIcon: () => <span data-testid="folder-icon" />,
}))

jest.mock('@/components/ui/popover', () => ({
  Popover: ({
    children,
    open,
    onOpenChange,
  }: {
    children: React.ReactNode
    open: boolean
    onOpenChange: (open: boolean) => void
  }) => (
    <div data-testid="popover" data-open={String(open)}>
      {typeof children === 'function' ? null : children}
      <button type="button" onClick={() => onOpenChange(!open)}>
        toggle-popover
      </button>
    </div>
  ),
  PopoverTrigger: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  PopoverContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="popover-content">{children}</div>
  ),
}))

jest.mock('@/components/ui/command', () => ({
  Command: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  CommandInput: ({ placeholder }: { placeholder?: string }) => (
    <input placeholder={placeholder} />
  ),
  CommandList: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  CommandEmpty: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  CommandGroup: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  CommandItem: ({
    children,
    onSelect,
    value,
  }: {
    children: React.ReactNode
    onSelect: () => void
    value: string
  }) => (
    <button type="button" onClick={onSelect} data-value={value}>
      {children}
    </button>
  ),
}))

import FolderSelectField from '../folder-select-field'

const mockFolders = [
  {
    name: 'INBOX',
    path: 'INBOX',
    type: 'INBOX',
    subfolders: [{ name: 'Work', path: 'INBOX/Work', type: 'NORMAL' }],
  },
  { name: 'Corbeille', path: 'Corbeille', type: 'TRASH' },
]

describe('FolderSelectField', () => {
  const mockOnChange = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    ;(useGetFoldersQuery as jest.Mock).mockReturnValue({
      data: mockFolders,
      isLoading: false,
    })
  })

  it('renders combobox with placeholder when no value selected', () => {
    render(<FolderSelectField value="" onChange={mockOnChange} />)
    expect(
      screen.getByRole('combobox', { name: 'folder_select.aria_label.string' })
    ).toHaveTextContent('folder_select.placeholder.string')
  })

  it('displays the selected folder with special folders translated', () => {
    render(<FolderSelectField value="INBOX/Work" onChange={mockOnChange} />)
    expect(screen.getByRole('combobox')).toHaveTextContent(
      'folders.inbox.string / Work'
    )
  })

  it('lists special folders under their translated name', () => {
    render(<FolderSelectField value="" onChange={mockOnChange} />)
    expect(
      screen.getByRole('button', { name: 'folders.trash.string' })
    ).toHaveAttribute('data-value', 'Corbeille')
  })

  it('calls onChange when a folder is selected', async () => {
    const user = userEvent.setup()
    render(<FolderSelectField value="" onChange={mockOnChange} />)
    await user.click(
      screen.getByRole('button', { name: 'folders.inbox.string / Work' })
    )
    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalledWith('INBOX/Work')
    })
  })

  it('disables combobox while folders are loading', () => {
    ;(useGetFoldersQuery as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
    })
    render(<FolderSelectField value="" onChange={mockOnChange} />)
    expect(screen.getByRole('combobox')).toBeDisabled()
  })

  it('fetches folders for the given accountId', () => {
    render(
      <FolderSelectField value="" onChange={mockOnChange} accountId="acc-9" />
    )
    expect(useGetFoldersQuery).toHaveBeenCalledWith({ accountId: 'acc-9' })
  })
})
