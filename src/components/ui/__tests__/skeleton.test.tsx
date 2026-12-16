import { Skeleton } from '@/components/ui/skeleton'
import '@testing-library/jest-dom'
import { render } from '@testing-library/react'

describe('Skeleton component', () => {
  it('renders a decorative block', () => {
    const { container } = render(<Skeleton />)
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.firstChild).toHaveAttribute('data-slot', 'skeleton')
  })

  it('takes its fill from the text color and shimmers unless motion is reduced', () => {
    const { container } = render(<Skeleton />)
    expect(container.firstChild).toHaveClass(
      'rounded-md bg-current/10 after:animate-shimmer motion-reduce:after:hidden'
    )
  })

  it('applies additional classes', () => {
    const { container } = render(<Skeleton className="extra-class" />)
    expect(container.firstChild).toHaveClass('extra-class')
  })

  it('passes additional props', () => {
    const { container } = render(<Skeleton data-testid="skeleton" />)
    expect(container.firstChild).toHaveAttribute('data-testid', 'skeleton')
  })
})
