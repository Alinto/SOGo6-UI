import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import MailListLoadingSkeleton from '../list-loading-skeleton'

jest.mock('../list-skeleton', () => ({
  __esModule: true,
  default: () => <div data-testid="mail-list-skeleton" />,
}))

describe('MailListLoadingSkeleton', () => {
  it('renders the skeleton and an sr-only status, without a spinner', () => {
    const { container } = render(<MailListLoadingSkeleton />)
    expect(screen.getByTestId('mail-list-skeleton')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('loading.string')
    expect(container.querySelector('.animate-spin')).toBeNull()
  })

  it('marks the skeleton busy, but not the status, so it is announced', () => {
    render(<MailListLoadingSkeleton />)
    expect(
      screen.getByTestId('mail-list-skeleton').closest('[aria-busy]')
    ).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('status').closest('[aria-busy]')).toBeNull()
  })
})
