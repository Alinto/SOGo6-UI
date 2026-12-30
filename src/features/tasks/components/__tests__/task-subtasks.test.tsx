import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

import type { Calendar } from '@/features/calendars/calendars-types'
import TaskSubtasks from '../task-subtasks'

const subtasks = [
  { id: 's1', key: 's1', title: 'Draft', status: 'completed' as const },
  { id: 's2', key: 's2', title: 'Review' },
]

const sharedCalendar = (canModify: boolean) =>
  ({
    key: 'shared',
    name: 'Shared',
    source_type: 'shared',
    rights: {
      public: canModify ? 'modify' : 'view-all',
      confidential: 'view-all',
      private: 'view-all',
      can_create_objects: false,
      can_erase_objects: false,
    },
  }) as unknown as Calendar

function setup(calendar?: Calendar, canAdd = true) {
  const handlers = {
    onToggleComplete: jest.fn().mockResolvedValue(undefined),
    onAdd: jest.fn().mockResolvedValue(undefined),
    onOpen: jest.fn(),
    onDelete: jest.fn(),
  }
  render(
    <TaskSubtasks
      subtasks={subtasks}
      calendar={calendar}
      canAdd={canAdd}
      {...handlers}
    />
  )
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

  it('offers neither adding nor deleting without these rights', () => {
    setup(sharedCalendar(true), false)
    expect(screen.queryByTestId('task-subtasks-add')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'actions.delete_named.string' })
    ).not.toBeInTheDocument()
    screen
      .getAllByRole('checkbox')
      .forEach((checkbox) => expect(checkbox).toBeEnabled())
  })

  it('cannot complete the subtasks of a read-only calendar', () => {
    setup(sharedCalendar(false), false)
    screen
      .getAllByRole('checkbox')
      .forEach((checkbox) => expect(checkbox).toBeDisabled())
  })
})
