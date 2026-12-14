import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

import TaskEmptyState from '../task-empty-state'

describe('TaskEmptyState', () => {
  it('renders the first-task message by default', () => {
    render(<TaskEmptyState onCreateClick={jest.fn()} />)
    expect(screen.getByText('empty.all.title.string')).toBeInTheDocument()
    expect(screen.getByText('empty.all.description.string')).toBeInTheDocument()
  })

  it('uses a message specific to the view', () => {
    render(<TaskEmptyState variant="upcoming" onCreateClick={jest.fn()} />)
    expect(screen.getByTestId('tasks-empty-state')).toHaveAttribute(
      'data-variant',
      'upcoming'
    )
    expect(screen.getByText('empty.upcoming.title.string')).toBeInTheDocument()
    expect(screen.queryByText('empty.all.title.string')).not.toBeInTheDocument()
  })

  it('calls onCreateClick from the button', async () => {
    const onCreateClick = jest.fn()
    render(<TaskEmptyState variant="today" onCreateClick={onCreateClick} />)
    await userEvent.click(screen.getByRole('button', { name: /new_task/ }))
    expect(onCreateClick).toHaveBeenCalled()
  })

  it('offers no create button in the completed and search views', () => {
    const { rerender } = render(
      <TaskEmptyState variant="completed" onCreateClick={jest.fn()} />
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    rerender(<TaskEmptyState variant="search" onCreateClick={jest.fn()} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
