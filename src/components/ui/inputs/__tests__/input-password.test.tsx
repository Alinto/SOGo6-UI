import { PasswordInput } from '@/components/ui/inputs/input-password'
import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

describe('PasswordInput component', () => {
  it('names the visibility button after what it does', () => {
    render(<PasswordInput />)
    const toggleButton = screen.getByRole('button', {
      name: 'show_password.string',
    })
    fireEvent.click(toggleButton)
    expect(toggleButton).toHaveAccessibleName('hide_password.string')
  })

  it('matches the snapshot', () => {
    const { asFragment } = render(<PasswordInput />)
    expect(asFragment()).toMatchSnapshot()
  })

  it('renders without crashing', () => {
    const { container } = render(<PasswordInput />)
    expect(container.querySelector('input')).toBeInTheDocument()
  })

  it('toggles password visibility when button is clicked', () => {
    const { container } = render(<PasswordInput />)
    const inputElement = container.querySelector('input')
    const toggleButton = screen.getByRole('button')

    // Initially, the input type should be password
    expect(inputElement).toHaveAttribute('type', 'password')

    // Click the button to show the password
    fireEvent.click(toggleButton)
    expect(inputElement).toHaveAttribute('type', 'text')

    // Click the button again to hide the password
    fireEvent.click(toggleButton)
    expect(inputElement).toHaveAttribute('type', 'password')
  })

  it('applies additional class names to the input', () => {
    const { container } = render(<PasswordInput className="extra-class" />)
    expect(container.querySelector('input')).toHaveClass('extra-class')
  })

  it('forwards props to the input element', () => {
    render(<PasswordInput placeholder="Enter password" />)
    const inputElement = screen.getByPlaceholderText('Enter password')
    expect(inputElement).toBeInTheDocument()
  })

  it('renders the correct icon based on password visibility', () => {
    render(<PasswordInput />)
    const toggleButton = screen.getByRole('button')

    // Initially, the EyeIcon should be rendered
    expect(screen.getByTestId('eye-icon')).toBeInTheDocument()

    // Click the button to show the password
    fireEvent.click(toggleButton)
    expect(screen.getByTestId('eye-closed-icon')).toBeInTheDocument()
  })
})
