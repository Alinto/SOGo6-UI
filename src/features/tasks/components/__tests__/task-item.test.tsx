import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}))

jest.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onSelect,
  }: {
    children: React.ReactNode
    onSelect?: () => void
  }) => (
    <button type="button" onClick={onSelect}>
      {children}
    </button>
  ),
}))

jest.mock('@/features/tasks/components/task-complete-checkbox', () => ({
  __esModule: true,
  default: ({ label, onToggle }: { label: string; onToggle: () => void }) => (
    <button type="button" data-testid="task-checkbox" onClick={onToggle}>
      {label}
    </button>
  ),
}))

import type { Calendar } from '@/features/calendars/calendars-types'
import type { Task } from '@/features/tasks/tasks-types'
import TaskItem from '../task-item'

const calendars = [
  { key: 'cal-1', id: 'cal-1', name: 'Personal', color: '#ff0000' },
] as unknown as Calendar[]

const task: Task = {
  id: 't1',
  key: 't1',
  title: 'Buy milk',
  calendar_key: 'cal-1',
  status: 'needs_action',
  priority: 1,
  due: '2020-01-01T00:00:00.000Z',
}

function renderItem(
  props: Partial<React.ComponentProps<typeof TaskItem>> = {}
) {
  const handlers = {
    onToggleComplete: jest.fn().mockResolvedValue(undefined),
    onEdit: jest.fn(),
    onDelete: jest.fn(),
    onToggleSelection: jest.fn(),
  }
  render(
    <TaskItem task={task} calendars={calendars} {...handlers} {...props} />
  )
  return handlers
}

const titleButton = () =>
  screen
    .getAllByRole('button', { name: 'Buy milk' })
    .find((button) => button.matches('[data-task-open]'))!

describe('TaskItem', () => {
  it('renders title, calendar, priority flag and an overdue due chip', () => {
    renderItem()
    expect(screen.getAllByText('Buy milk').length).toBeGreaterThan(0)
    expect(screen.getByText('Personal')).toBeInTheDocument()
    expect(screen.getByTestId('task-priority-flag')).toHaveAttribute(
      'data-level',
      'high'
    )
    expect(screen.getByTestId('task-due-chip')).toHaveAttribute(
      'data-tone',
      'overdue'
    )
    // Not told by the colour alone.
    expect(screen.getByTestId('task-due-chip')).toHaveTextContent(
      'overdue.string'
    )
    // The checkbox and the menu are beside the button, not inside it.
    expect(titleButton().children).toHaveLength(0)
  })

  it('hides the calendar when asked', () => {
    renderItem({ hideCalendar: true })
    expect(screen.queryByText('Personal')).not.toBeInTheDocument()
  })

  it('shows a description preview, labels and subtask progress', () => {
    renderItem({
      task: { ...task, description: 'Semi-skimmed', categories: ['Home'] },
      subtaskProgress: { done: 1, total: 3 },
    })
    expect(screen.getByTestId('task-item-description')).toHaveTextContent(
      'Semi-skimmed'
    )
    expect(screen.getByText('Home')).toBeInTheDocument()
    expect(screen.getByTestId('task-item-subtasks')).toBeInTheDocument()
  })

  it('opens the task when the row is clicked', async () => {
    const { onEdit } = renderItem()
    await userEvent.click(titleButton())
    expect(onEdit).toHaveBeenCalledWith('t1')
  })

  it('opens the task with the keyboard', async () => {
    const { onEdit } = renderItem()
    titleButton().focus()
    await userEvent.keyboard('{Enter}')
    expect(onEdit).toHaveBeenCalledWith('t1')
  })

  it('edits and deletes from the row menu', async () => {
    const { onEdit, onDelete } = renderItem()
    await userEvent.click(screen.getByText('actions.edit.string'))
    await userEvent.click(screen.getByText('actions.delete.string'))
    expect(onEdit).toHaveBeenCalledWith('t1')
    expect(onDelete).toHaveBeenCalledWith('t1')
  })

  it('toggles completion from the checkbox without opening the task', async () => {
    const { onToggleComplete, onEdit } = renderItem()
    await userEvent.click(screen.getByTestId('task-checkbox'))
    expect(onToggleComplete).toHaveBeenCalledWith(task)
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('toggles selection on row click in selection mode', async () => {
    const { onToggleSelection, onEdit } = renderItem({ selectionMode: true })
    expect(screen.getByTestId('task-select-checkbox')).toBeInTheDocument()
    await userEvent.click(titleButton())
    expect(onToggleSelection).toHaveBeenCalledWith('t1')
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('shows a progress ring for in-progress tasks', () => {
    renderItem({
      task: { ...task, status: 'in_process', percent_complete: 40 },
    })
    expect(screen.getByTestId('task-progress-ring')).toHaveAttribute(
      'aria-label',
      '40%'
    )
  })

  it('strikes through completed tasks', () => {
    renderItem({ task: { ...task, status: 'completed' } })
    const title = screen
      .getAllByText('Buy milk')
      .find((el) => el.matches('[data-task-open]'))
    expect(title).toHaveClass('line-through')
  })

  it('marks the open task as active', () => {
    renderItem({ isActive: true })
    expect(screen.getByTestId('task-item-t1')).toHaveAttribute(
      'data-active',
      'true'
    )
  })
})
