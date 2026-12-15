import { useAppSelector } from '@/lib/redux/hooks'
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import Layout from '../layout'

const mockPush = jest.fn()
jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
  usePathname: () => '/auth/login',
}))

// Not authenticated by default; individual tests can override.
jest.mock('@/lib/redux/hooks', () => ({
  useAppSelector: jest.fn(() => false),
}))

describe('Auth Login Layout', () => {
  afterEach(() => {
    jest.mocked(useAppSelector).mockReturnValue(false)
    mockPush.mockClear()
    window.history.replaceState(null, '', '/en/auth/login')
  })

  it('renders children correctly', () => {
    render(
      <Layout>
        <div data-testid="test-content">Test Content</div>
      </Layout>
    )

    expect(screen.getByTestId('test-content')).toBeInTheDocument()
    expect(screen.getByText('Test Content')).toBeInTheDocument()
  })

  it('renders without crashing', () => {
    const { container } = render(
      <Layout>
        <div>Child Component</div>
      </Layout>
    )

    expect(container).toBeTruthy()
  })

  it('renders the SOGo wordmark in the theme color', () => {
    render(
      <Layout>
        <div>Test</div>
      </Layout>
    )

    const logo = screen.getByRole('img', { name: 'SOGo' })
    expect(logo).toHaveClass('text-ring')
  })

  it('renders multiple children', () => {
    render(
      <Layout>
        <div data-testid="child-1">Child 1</div>
        <div data-testid="child-2">Child 2</div>
      </Layout>
    )

    expect(screen.getByTestId('child-1')).toBeInTheDocument()
    expect(screen.getByTestId('child-2')).toBeInTheDocument()
  })

  it('renders the step in a centered card under the header menus', () => {
    render(
      <Layout>
        <div data-testid="test-content">Test</div>
      </Layout>
    )

    expect(screen.getByTestId('login-card')).toContainElement(
      screen.getByTestId('test-content')
    )
    expect(screen.getByRole('main')).toContainElement(
      screen.getByTestId('login-card')
    )
    expect(screen.getByRole('banner')).toBeInTheDocument()
  })

  it('redirects to /u/0/INBOX and does not render children when already authenticated', () => {
    jest.mocked(useAppSelector).mockReturnValue(true)

    render(
      <Layout>
        <div data-testid="test-content">Test Content</div>
      </Layout>
    )

    expect(mockPush).toHaveBeenCalledWith('/u/0/INBOX')
    expect(screen.queryByTestId('test-content')).not.toBeInTheDocument()
  })

  it('keeps the callback mounted when a token is already in the hash', () => {
    jest.mocked(useAppSelector).mockReturnValue(true)
    window.history.replaceState(null, '', '/en/auth/login/sso#token=abc')

    render(
      <Layout>
        <div data-testid="test-content">Test Content</div>
      </Layout>
    )

    expect(screen.getByTestId('test-content')).toBeInTheDocument()
    expect(mockPush).not.toHaveBeenCalled()
  })
})
