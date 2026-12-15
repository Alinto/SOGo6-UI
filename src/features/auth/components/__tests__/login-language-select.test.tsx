import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoginLanguageSelect from '../login-language-select'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}))

jest.mock('@/lib/i18n/config', () => ({
  getLocales: () => ['en', 'fr'],
  routing: { locales: ['en', 'fr'] },
}))

const mockReplace = jest.fn()
jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: mockReplace }),
  usePathname: () => '/auth/login',
}))

describe('LoginLanguageSelect', () => {
  beforeAll(() => {
    // Radix Select needs these, jsdom has none of them.
    Element.prototype.hasPointerCapture = () => false
    Element.prototype.scrollIntoView = () => {}
  })

  beforeEach(() => mockReplace.mockClear())

  it('shows the current language with an accessible label', () => {
    render(<LoginLanguageSelect />)
    const trigger = screen.getByRole('combobox', {
      name: 'language.label.string',
    })
    expect(trigger).toHaveTextContent('English')
  })

  it('lists every locale', async () => {
    const user = userEvent.setup()
    render(<LoginLanguageSelect />)
    await user.click(screen.getByRole('combobox'))
    expect(screen.getByRole('option', { name: 'English' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Français' })).toBeInTheDocument()
  })

  it('reloads the login page in the selected language', async () => {
    const user = userEvent.setup()
    render(<LoginLanguageSelect />)
    await user.click(screen.getByRole('combobox'))
    await user.click(screen.getByRole('option', { name: 'Français' }))
    expect(mockReplace).toHaveBeenCalledWith('/auth/login', { locale: 'fr' })
  })
})
