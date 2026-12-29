import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AddButton from '../add-button'

describe('AddButton', () => {
  it('shows its text next to the +, hidden on phones but kept as its name', () => {
    render(<AddButton label="Add phone" />)
    const button = screen.getByRole('button', { name: 'Add phone' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveClass('max-md:size-8')
    expect(screen.getByText('Add phone')).toHaveClass('max-md:sr-only')
  })

  it('adds on click', async () => {
    const onClick = jest.fn()
    render(<AddButton label="Add phone" onClick={onClick} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add phone' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
