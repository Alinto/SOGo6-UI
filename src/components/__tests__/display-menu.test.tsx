import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DisplayMenu from '../display-menu'

const mockSetTheme = jest.fn()
let mockTheme = 'light'
jest.mock('next-themes', () => ({
  useTheme: () => ({ theme: mockTheme, setTheme: mockSetTheme }),
}))

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

describe('DisplayMenu', () => {
  beforeEach(() => {
    mockSetTheme.mockClear()
    mockTheme = 'light'
  })

  it('renders an icon button with an accessible name', () => {
    render(<DisplayMenu />)
    expect(
      screen.getByRole('button', { name: 'theme.display.string' })
    ).toBeInTheDocument()
  })

  it('lists the themes and the accessibility themes, current one checked', async () => {
    mockTheme = 'dark'
    const user = userEvent.setup()
    render(<DisplayMenu />)
    await user.click(
      screen.getByRole('button', { name: 'theme.display.string' })
    )

    const items = screen.getAllByRole('menuitemradio')
    expect(items.map((item) => item.textContent)).toEqual([
      'theme.light.string',
      'theme.dark.string',
      'theme.system.string',
      'theme.dyslexia.string',
      'theme.protanopia.string',
      'theme.deuteranopia.string',
      'theme.tritanopia.string',
    ])
    expect(
      screen.getByRole('menuitemradio', { name: 'theme.dark.string' })
    ).toHaveAttribute('aria-checked', 'true')
  })

  it('applies the picked theme', async () => {
    const user = userEvent.setup()
    render(<DisplayMenu />)
    await user.click(
      screen.getByRole('button', { name: 'theme.display.string' })
    )
    await user.click(
      screen.getByRole('menuitemradio', { name: 'theme.dyslexia.string' })
    )
    expect(mockSetTheme).toHaveBeenCalledWith('dyslexia')
  })
})
