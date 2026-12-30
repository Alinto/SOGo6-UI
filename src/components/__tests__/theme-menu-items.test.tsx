import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ThemeMenuItems from '../theme-menu-items'

const mockSetTheme = jest.fn()

jest.mock('next-themes', () => ({
  useTheme: () => ({ theme: 'light', setTheme: mockSetTheme }),
}))

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

describe('ThemeMenuItems', () => {
  it('is reached with the arrow keys and keeps the menu open', async () => {
    const user = userEvent.setup()
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <ThemeMenuItems />
        </DropdownMenuContent>
      </DropdownMenu>
    )
    screen.getByText('open').focus()
    await user.keyboard('{Enter}')

    const light = screen.getByRole('menuitemradio', {
      name: 'theme.light.string',
    })
    expect(light).toHaveFocus()
    expect(light).toBeChecked()

    await user.keyboard('{ArrowDown}')
    const dark = screen.getByRole('menuitemradio', {
      name: 'theme.dark.string',
    })
    await waitFor(() => expect(dark).toHaveFocus())
    await user.keyboard('{Enter}')
    expect(mockSetTheme).toHaveBeenCalledWith('dark')
    expect(dark).toBeInTheDocument()
  })
})
