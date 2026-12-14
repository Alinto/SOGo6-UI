import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('../task-item', () => ({
  __esModule: true,
  default: ({ task, isActive }: { task: { title: string }; isActive: boolean }) => (
    <li data-testid="task-item" data-active={isActive || undefined}>
      {task.title}
    </li>
  ),
}))

import type { TaskGroup } from '../../utils/task-grouping'
import TaskList from '../task-list'

const calendars = [{ key: 'cal-1', name: 'Personal', description: null }]

const baseProps = {
  calendars,
  onToggleComplete: jest.fn(),
  onEdit: jest.fn(),
  onDelete: jest.fn(),
  onCreateClick: jest.fn(),
}

const groups: TaskGroup[] = [
  {
    id: 'today',
    kind: 'date',
    dateGroup: 'today',
    tasks: [{ id: 't1', key: 't1', title: 'Buy milk', calendar_key: 'cal-1' }],
  },
  {
    id: 'no_date',
    kind: 'date',
    dateGroup: 'no_date',
    tasks: [{ id: 't2', key: 't2', title: 'Call Bob', calendar_key: 'cal-1' }],
  },
]

describe('TaskList', () => {
  it('shows a skeleton while loading', () => {
    render(<TaskList {...baseProps} groups={[]} isLoading />)
    expect(screen.getByTestId('tasks-list-skeleton')).toBeInTheDocument()
  })

  it('shows the error state with retry, never the empty state', () => {
    const onRetry = jest.fn()
    render(
      <TaskList {...baseProps} groups={[]} isLoading={false} isError onRetry={onRetry} />
    )
    expect(screen.getByTestId('tasks-error-state')).toBeInTheDocument()
    expect(screen.queryByTestId('tasks-empty-state')).not.toBeInTheDocument()
    screen.getByText('load_error.retry.string').click()
    expect(onRetry).toHaveBeenCalled()
  })

  it('prefers the skeleton over the error while loading', () => {
    render(<TaskList {...baseProps} groups={[]} isLoading isError />)
    expect(screen.getByTestId('tasks-list-skeleton')).toBeInTheDocument()
  })

  it('shows the empty state of the view when no group has tasks', () => {
    render(
      <TaskList {...baseProps} groups={[]} isLoading={false} emptyVariant="overdue" />
    )
    expect(screen.getByTestId('tasks-empty-state')).toHaveAttribute(
      'data-variant',
      'overdue'
    )
  })

  it('renders one titled section per group', () => {
    render(
      <TaskList {...baseProps} groups={groups} isLoading={false} activeTaskKey="t2" />
    )
    expect(screen.getByTestId('tasks-group-today')).toHaveTextContent(
      'groups.today.string'
    )
    expect(screen.getByTestId('tasks-group-no_date')).toHaveTextContent(
      'groups.no_date.string'
    )
    const items = screen.getAllByTestId('task-item')
    expect(items).toHaveLength(2)
    expect(items[1]).toHaveAttribute('data-active', 'true')
  })

  it('renders an ungrouped list without section titles', () => {
    render(
      <TaskList
        {...baseProps}
        groups={[{ id: 'all', kind: 'none', tasks: groups[0].tasks }]}
        isLoading={false}
      />
    )
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    expect(screen.getByText('Buy milk')).toBeInTheDocument()
  })
})
