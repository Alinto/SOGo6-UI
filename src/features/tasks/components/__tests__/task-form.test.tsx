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
      { name: 'Work', color: '#22c55e', is_default: false },
    ],
    isLoaded: true,
  }),
}))

// The picker is covered by its own tests; here it is a plain text field.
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

jest.mock('@/components/ui/reminder-picker', () => ({
  ReminderPicker: ({
    value,
    onChange,
  }: {
    value: string
    onChange: (value: string) => void
  }) => (
    <select
      data-testid="task-form-reminder"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="-1">none</option>
      <option value="15">15</option>
    </select>
  ),
}))

jest.mock('@/components/ui/collapsible', () => ({
  Collapsible: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  CollapsibleTrigger: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  CollapsibleContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}))

jest.mock('@/components/ui/dialog', () => ({
  Dialog: ({
    children,
    open,
  }: {
    children: React.ReactNode
    open?: boolean
  }) => (open ? <div data-testid="task-form-dialog">{children}</div> : null),
  DialogContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogHeader: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="task-form-header">{children}</div>
  ),
  DialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2>{children}</h2>
  ),
}))

jest.mock('@/components/ui/select', () => ({
  Select: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectItem: ({
    children,
    value,
  }: {
    children: React.ReactNode
    value: string
  }) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectValue: () => null,
}))

import TaskForm from '../task-form'

const calendars = [
  { key: 'cal-1', id: 'cal-1', name: 'Personal', description: null },
]

function renderForm(
  props: Partial<React.ComponentProps<typeof TaskForm>> = {}
) {
  const onSubmit = jest.fn().mockResolvedValue(undefined)
  const onClose = jest.fn()
  render(
    <TaskForm
      open
      calendars={calendars}
      onClose={onClose}
      onSubmit={onSubmit}
      {...props}
    />
  )
  return { onSubmit, onClose }
}

describe('TaskForm', () => {
  it('renders the create form when open', () => {
    renderForm()
    expect(screen.getByTestId('task-form-dialog')).toBeInTheDocument()
    expect(screen.getByText('form.create_title.string')).toBeInTheDocument()
    expect(screen.getByTestId('task-form-due')).toBeInTheDocument()
  })

  it('does not render when closed', () => {
    renderForm({ open: false })
    expect(screen.queryByTestId('task-form-dialog')).not.toBeInTheDocument()
  })

  it('shows the edit title and values of a task', () => {
    renderForm({
      task: { id: 't1', key: 't1', title: 'Existing', calendar_key: 'cal-1' },
    })
    expect(screen.getByText('form.edit_title.string')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Existing')).toBeInTheDocument()
  })

  it('shows the progress slider for in_process tasks', () => {
    renderForm({
      task: {
        id: 't1',
        key: 't1',
        title: 'In progress task',
        calendar_key: 'cal-1',
        status: 'in_process',
        percent_complete: 40,
      },
    })
    expect(screen.getByTestId('task-progress-field')).toBeInTheDocument()
    expect(screen.getByRole('slider')).toHaveValue('40')
  })

  it('puts the title field in the header, named by its placeholder', () => {
    renderForm()
    const title = screen.getByLabelText('form.title.string')
    expect(title).toHaveAttribute(
      'placeholder',
      'form_title_placeholder.string'
    )
    // The header holds the field, outside the form body.
    expect(screen.getByTestId('task-form-header')).toContainElement(title)
    expect(screen.getByTestId('task-form')).not.toContainElement(title)
  })

  it('completes an in progress task saved at 100%', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm({
      task: {
        id: 't1',
        key: 't1',
        title: 'Almost done',
        calendar_key: 'cal-1',
        status: 'in_process',
        percent_complete: 100,
      },
    })
    await user.click(screen.getByRole('button', { name: 'form.save.string' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0][0].body).toEqual(
      expect.objectContaining({ status: 'completed', percent_complete: 100 })
    )
  })

  it('prefills a new task from a draft', () => {
    renderForm({
      draft: { title: 'Reply to Alice', description: 'From email' },
    })
    expect(screen.getByDisplayValue('Reply to Alice')).toBeInTheDocument()
    expect(screen.getByDisplayValue('From email')).toBeInTheDocument()
  })

  it('asks for a due date before offering a reminder', () => {
    renderForm()
    expect(screen.queryByTestId('task-form-reminder')).not.toBeInTheDocument()
    expect(
      screen.getByText('detail.reminder_needs_due.string')
    ).toBeInTheDocument()
  })

  it('submits a new task with its labels and reminder', async () => {
    const user = userEvent.setup()
    const { onSubmit, onClose } = renderForm()
    await user.type(screen.getByLabelText('form.title.string'), 'New task')
    await user.type(screen.getByTestId('task-form-due'), '2030-07-15T10:00')
    await user.selectOptions(screen.getByTestId('task-form-reminder'), '15')
    await user.click(
      screen.getByRole('button', { name: 'labels.choose.string' })
    )
    await user.click(
      screen.getByRole('checkbox', { name: 'labels.CAL_MEETING' })
    )
    await user.click(screen.getByRole('checkbox', { name: 'Work' }))
    await user.click(screen.getByRole('button', { name: 'form.save.string' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    const { calendarKey, body } = onSubmit.mock.calls[0][0]
    expect(calendarKey).toBe('cal-1')
    expect(body).toEqual(
      expect.objectContaining({
        title: 'New task',
        categories: ['CAL_MEETING', 'Work'],
        reminders: [{ method: 'popup', minutes_before: 15 }],
        due: new Date('2030-07-15T10:00').toISOString(),
      })
    )
    expect(onClose).toHaveBeenCalled()
  })

  it('links a subtask to its parent', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm({
      draft: { title: 'Child', parentUid: 'parent-uid' },
    })
    await user.click(screen.getByRole('button', { name: 'form.save.string' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0][0].body.related_to).toEqual([
      { uid: 'parent-uid', relation_type: 'parent' },
    ])
  })

  it('blocks submit when due is before start', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()
    await user.type(screen.getByLabelText('form.title.string'), 'New task')
    await user.type(screen.getByTestId('task-form-start'), '2024-07-16T10:00')
    await user.type(screen.getByTestId('task-form-due'), '2024-07-15T10:00')
    await user.click(screen.getByRole('button', { name: 'form.save.string' }))
    await waitFor(() => {
      expect(
        screen.getByText('form.errors.date_order.string')
      ).toBeInTheDocument()
    })
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
