import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

import TaskSubtasks from '../task-subtasks'

const subtasks = [
  { id: 's1', key: 's1', title: 'Draft', status: 'completed' as const },
  { id: 's2', key: 's2', title: 'Review' },
]

function setup(disabled = false) {
  const handlers = {
    onToggleComplete: jest.fn().mockResolvedValue(undefined),
    onAdd: jest.fn().mockResolvedValue(undefined),
    onOpen: jest.fn(),
    onDelete: jest.fn(),
  }
  render(<TaskSubtasks subtasks={subtasks} disabled={disabled} {...handlers} />)
  return handlers
}

describe('TaskSubtasks', () => {
  it('lists subtasks with their progress', () => {
    setup()
    expect(screen.getByText('Draft')).toHaveClass('line-through')
    expect(screen.getByText('subtasks_count.string')).toBeInTheDocument()
  })

  it('adds, opens and deletes subtasks', async () => {
    const { onAdd, onOpen, onDelete } = setup()
    const input = screen.getByTestId('task-subtasks-add')
    await userEvent.type(input, 'Send{Enter}')
    expect(onAdd).toHaveBeenCalledWith('Send')
    await waitFor(() => expect(input).toHaveValue(''))
    await userEvent.click(screen.getByText('Review'))
    expect(onOpen).toHaveBeenCalledWith('s2')
    await userEvent.click(
      screen.getAllByRole('button', { name: 'actions.delete_named.string' })[1]
    )
    expect(onDelete).toHaveBeenCalledWith('s2')
  })

  it('is read-only when disabled', () => {
    setup(true)
    expect(screen.queryByTestId('task-subtasks-add')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'actions.delete_named.string' })
    ).not.toBeInTheDocument()
  })
})
