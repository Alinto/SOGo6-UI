import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

import type { Calendar } from '@/features/calendars/calendars-types'
import TaskQuickAdd, { getQuickAddDue } from '../task-quick-add'

const calendars = [
  { key: 'cal-1', id: 'cal-1', name: 'Personal' },
  { key: 'cal-2', id: 'cal-2', name: 'Work' },
] as unknown as Calendar[]

describe('getQuickAddDue', () => {
  const now = new Date(2026, 11, 14, 15, 0)
  it('dates the task for the view it is added from', () => {
    expect(getQuickAddDue('today', now)).toBe(new Date(2026, 11, 14).toISOString())
    expect(getQuickAddDue('upcoming', now)).toBe(
      new Date(2026, 11, 15).toISOString()
    )
    expect(getQuickAddDue('all', now)).toBeNull()
  })
})

describe('TaskQuickAdd', () => {
  const setup = (props: Partial<React.ComponentProps<typeof TaskQuickAdd>> = {}) => {
    const onCreate = jest.fn().mockResolvedValue(undefined)
    render(
      <TaskQuickAdd
        calendars={calendars}
        statusFilter="all"
        selectedCalendarKey={null}
        selectedCategory={null}
        onCreate={onCreate}
        {...props}
      />
    )
    return onCreate
  }

  it('creates a task in the first calendar on Enter and clears the field', async () => {
    const onCreate = setup()
    const input = screen.getByTestId('tasks-quick-add-input')
    await userEvent.type(input, 'Buy milk{Enter}')
    await waitFor(() => expect(input).toHaveValue(''))
    expect(onCreate).toHaveBeenCalledWith({
      calendarKey: 'cal-1',
      body: expect.objectContaining({ title: 'Buy milk', due: null, categories: [] }),
    })
  })

  it('uses the filtered calendar and label', async () => {
    const onCreate = setup({ selectedCalendarKey: 'cal-2', selectedCategory: 'Home' })
    await userEvent.type(screen.getByTestId('tasks-quick-add-input'), 'X{Enter}')
    await waitFor(() => expect(onCreate).toHaveBeenCalled())
    expect(onCreate.mock.calls[0][0].calendarKey).toBe('cal-2')
    expect(onCreate.mock.calls[0][0].body.categories).toEqual(['Home'])
  })

  it('ignores blank titles', async () => {
    const onCreate = setup()
    await userEvent.type(screen.getByTestId('tasks-quick-add-input'), '   {Enter}')
    expect(onCreate).not.toHaveBeenCalled()
  })

  it('is hidden in the completed view and without a writable calendar', () => {
    const { rerender } = render(
      <TaskQuickAdd
        calendars={calendars}
        statusFilter="completed"
        selectedCalendarKey={null}
        selectedCategory={null}
        onCreate={jest.fn()}
      />
    )
    expect(screen.queryByTestId('tasks-quick-add')).not.toBeInTheDocument()
    rerender(
      <TaskQuickAdd
        calendars={[]}
        statusFilter="all"
        selectedCalendarKey={null}
        selectedCategory={null}
        onCreate={jest.fn()}
      />
    )
    expect(screen.queryByTestId('tasks-quick-add')).not.toBeInTheDocument()
  })
})
