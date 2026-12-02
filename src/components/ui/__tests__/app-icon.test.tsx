import { render } from '@testing-library/react'
import { AppIcon } from '../app-icon'

describe('AppIcon', () => {
  it('renders the Lucide icon matching the name', () => {
    const { container } = render(<AppIcon name="inbox" />)
    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
    expect(svg).toHaveClass('lucide-inbox')
  })

  it('forwards Lucide props', () => {
    const { container } = render(
      <AppIcon name="trash-2" className="h-4 w-4" size={12} />
    )
    const svg = container.querySelector('svg')
    expect(svg).toHaveClass('h-4', 'w-4')
    expect(svg).toHaveAttribute('width', '12')
  })
})
