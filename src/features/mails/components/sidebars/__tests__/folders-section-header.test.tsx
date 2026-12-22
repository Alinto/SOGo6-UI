import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FoldersSectionHeader from '../folders-section-header'

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))

jest.mock('next/navigation', () => ({
  useParams: jest.fn(() => ({ account: '0' })),
}))

jest.mock('@/components/ui/sidebar', () => ({
  SidebarGroupLabel: ({ children, ...props }: any) => (
    <div {...props}>{children}</div>
  ),
}))

jest.mock('@/features/mails/components/sidebars/create-folder-dialog', () => ({
  CreateFolderDialog: ({ open, accountId, parentPath }: any) =>
    open ? (
      <div data-testid="create-folder-dialog">
        {accountId}:{parentPath || 'root'}
      </div>
    ) : null,
}))

import { useParams } from 'next/navigation'

describe('FoldersSectionHeader', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(useParams as jest.Mock).mockReturnValue({ account: '0' })
  })

  it('shows the folders title', () => {
    render(<FoldersSectionHeader />)
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'folders.section.title.string',
      })
    ).toBeInTheDocument()
  })

  it('creates a top-level folder in the current mailbox', async () => {
    const user = userEvent.setup()
    ;(useParams as jest.Mock).mockReturnValue({ account: '1' })
    render(<FoldersSectionHeader />)

    await user.click(
      screen.getByRole('button', {
        name: 'account_switcher.new_folder.string',
      })
    )
    expect(screen.getByTestId('create-folder-dialog')).toHaveTextContent(
      '1:root'
    )
  })

  it('keeps the mailbox actions out of the folders heading', () => {
    render(<FoldersSectionHeader />)
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })
})
