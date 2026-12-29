import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}))

jest.mock('@/features/calendars/hooks/use-calendar-label-options', () => ({
  useCalendarLabelOptions: () => ({
    labels: [
      { name: 'CAL_MEETING', color: '#7367f0', is_default: true },
      { name: 'Home', color: '#00f', is_default: false },
    ],
    isLoaded: true,
  }),
}))

jest.mock('@/components/ui/dates/date-time-picker', () => ({
  __esModule: true,
  default: ({
    value,
    onChange,
    'data-testid': testId,
  }: {
    value: string
    onChange: (value: string) => void
    'data-testid'?: string
  }) => (
    <input
      data-testid={testId}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}))

import type { Calendar } from '@/features/calendars/calendars-types'
import type { Task } from '../../tasks-types'
import TaskDetailPanel from '../task-detail-panel'

const sharedRights = (level: 'view-all' | 'modify', erase: boolean) => ({
  public: level,
  confidential: level,
  private: level,
  can_create_objects: level === 'modify',
  can_erase_objects: erase,
})

const calendars = [
  { key: 'cal-1', id: 'cal-1', name: 'Personal', color: '#f00' },
  {
    key: 'cal-ro',
    id: 'cal-ro',
    name: 'Shared',
    source_type: 'shared',
    rights: sharedRights('view-all', false),
  },
  {
    key: 'cal-rw',
    id: 'cal-rw',
    name: 'Shared editable',
    source_type: 'shared',
    rights: sharedRights('modify', false),
  },
] as unknown as Calendar[]

const task: Task = {
  id: 't1',
  key: 't1',
  uid: 'uid-1',
  title: 'Write report',
  description: 'Q4 numbers',
  calendar_key: 'cal-1',
  status: 'needs_action',
  priority: 0,
  due: '2030-01-10T09:00:00.000Z',
}
const subtask: Task = {
  id: 's1',
  key: 's1',
  title: 'Collect data',
  calendar_key: 'cal-1',
  related_to: [{ uid: 'uid-1', relation_type: 'parent' }],
}

function setup(
  props: Partial<React.ComponentProps<typeof TaskDetailPanel>> = {}
) {
  const handlers = {
    onClose: jest.fn(),
    onOpenTask: jest.fn(),
    onDelete: jest.fn(),
    onToggleComplete: jest.fn().mockResolvedValue(undefined),
    onUpdate: jest.fn().mockResolvedValue(undefined),
    onCreate: jest.fn().mockResolvedValue(undefined),
  }
  render(
    <TaskDetailPanel
      taskKey="t1"
      allTasks={[task, subtask]}
      calendars={calendars}
      {...handlers}
      {...props}
    />
  )
  return handlers
}

describe('TaskDetailPanel', () => {
  it('shows the task and its subtasks', () => {
    setup()
    expect(screen.getByTestId('task-detail-title')).toHaveValue('Write report')
    expect(screen.getByTestId('task-detail-description')).toHaveValue(
      'Q4 numbers'
    )
    expect(screen.getByText('Collect data')).toBeInTheDocument()
    expect(screen.getByText('Personal')).toBeInTheDocument()
  })

  it('saves the title on blur, only when it changed', async () => {
    const { onUpdate } = setup()
    const title = screen.getByTestId('task-detail-title')
    await userEvent.click(title)
    await userEvent.tab()
    expect(onUpdate).not.toHaveBeenCalled()
    await userEvent.type(title, ' now{Enter}')
    expect(onUpdate).toHaveBeenCalledWith('t1', { title: 'Write report now' })
  })

  it('restores an emptied title instead of saving it', async () => {
    const { onUpdate } = setup()
    const title = screen.getByTestId('task-detail-title')
    await userEvent.clear(title)
    await userEvent.tab()
    expect(onUpdate).not.toHaveBeenCalled()
    expect(title).toHaveValue('Write report')
  })

  it('saves the description on blur', async () => {
    const { onUpdate } = setup()
    const description = screen.getByTestId('task-detail-description')
    await userEvent.clear(description)
    await userEvent.tab()
    expect(onUpdate).toHaveBeenCalledWith('t1', { description: null })
  })

  it('saves a calendar label chosen for the task', async () => {
    const { onUpdate } = setup()
    await userEvent.click(
      screen.getByRole('button', { name: 'labels.choose.string' })
    )
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'labels.CAL_MEETING' })
    )
    expect(onUpdate).toHaveBeenCalledWith('t1', { categories: ['CAL_MEETING'] })
  })

  it('keeps every label checked in a row, before the server answers', async () => {
    const onUpdate = jest.fn().mockResolvedValue(undefined)
    setup({ onUpdate })
    await userEvent.click(
      screen.getByRole('button', { name: 'labels.choose.string' })
    )
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'labels.CAL_MEETING' })
    )
    await userEvent.click(screen.getByRole('checkbox', { name: 'Home' }))
    expect(onUpdate).toHaveBeenLastCalledWith('t1', {
      categories: ['CAL_MEETING', 'Home'],
    })
  })

  it('changes the status with its implied progress', async () => {
    const { onUpdate } = setup()
    await userEvent.click(
      screen.getByRole('radio', { name: 'status.completed.string' })
    )
    expect(onUpdate).toHaveBeenCalledWith(
      't1',
      expect.objectContaining({ status: 'completed', percent_complete: 100 })
    )
  })

  it('renders the real reminder picker outside any form', () => {
    setup()
    expect(
      screen.getByRole('combobox', {
        name: 'detail.properties.reminder.string',
      })
    ).toHaveTextContent('duration-picker.noReminder')
  })

  it('shows the saved reminder', () => {
    setup({
      allTasks: [
        { ...task, reminders: [{ method: 'popup', minutes_before: 15 }] },
      ],
    })
    expect(
      screen.getByRole('combobox', {
        name: 'detail.properties.reminder.string',
      })
    ).toHaveTextContent('duration-picker.15min')
  })

  it('clears the due date', async () => {
    const { onUpdate } = setup()
    await userEvent.clear(screen.getByTestId('task-detail-due'))
    expect(onUpdate).toHaveBeenCalledWith('t1', { due: null })
  })

  it('adds a subtask linked to the task', async () => {
    const { onCreate } = setup()
    await userEvent.type(
      screen.getByTestId('task-subtasks-add'),
      'Draft{Enter}'
    )
    await waitFor(() => expect(onCreate).toHaveBeenCalled())
    expect(onCreate).toHaveBeenCalledWith({
      calendarKey: 'cal-1',
      body: expect.objectContaining({
        title: 'Draft',
        related_to: [{ uid: 'uid-1', relation_type: 'parent' }],
      }),
    })
  })

  it('links a subtask back to its parent and offers no nested subtasks', async () => {
    const { onOpenTask } = setup({ taskKey: 's1' })
    expect(screen.queryByTestId('task-subtasks')).not.toBeInTheDocument()
    await userEvent.click(screen.getByText('detail.subtasks.parent.string'))
    expect(onOpenTask).toHaveBeenCalledWith('t1')
  })

  it('is read-only in a calendar the user cannot write', () => {
    setup({ allTasks: [{ ...task, calendar_key: 'cal-ro' }] })
    expect(screen.getByTestId('task-detail-title')).toHaveAttribute('readonly')
    expect(screen.queryByTestId('task-subtasks-add')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'detail.more_actions.string' })
    ).not.toBeInTheDocument()
  })

  it('offers the delete action in a personal calendar', () => {
    setup()
    expect(
      screen.getByRole('button', { name: 'detail.more_actions.string' })
    ).toBeInTheDocument()
  })

  it('is editable in a shared calendar with the modify right, without delete when erasing is not granted', () => {
    setup({ allTasks: [{ ...task, calendar_key: 'cal-rw' }, subtask] })
    expect(screen.getByTestId('task-detail-title')).not.toHaveAttribute(
      'readonly'
    )
    expect(
      screen.queryByRole('button', { name: 'actions.delete.string' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'detail.more_actions.string' })
    ).not.toBeInTheDocument()
  })

  it('says when the task is gone, and closes', async () => {
    const { onClose } = setup({ taskKey: 'missing' })
    expect(screen.getByText('detail.not_found.string')).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'detail.close.string' })
    )
    expect(onClose).toHaveBeenCalled()
  })
})
