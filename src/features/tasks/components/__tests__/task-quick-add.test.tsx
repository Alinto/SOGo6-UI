import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: { calendar?: string }) =>
    values?.calendar ? `${key}:${values.calendar}` : key,
}))

jest.mock('@/hooks/use-is-other-owner', () => ({
  useIsOtherOwner: () => (owner?: string | null) =>
    Boolean(owner) && owner !== 'me@example.org',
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
    expect(getQuickAddDue('today', now)).toBe(
      new Date(2026, 11, 14).toISOString()
    )
    expect(getQuickAddDue('upcoming', now)).toBe(
      new Date(2026, 11, 15).toISOString()
    )
    expect(getQuickAddDue('all', now)).toBeNull()
  })
})

describe('TaskQuickAdd', () => {
  const setup = (
    props: Partial<React.ComponentProps<typeof TaskQuickAdd>> = {}
  ) => {
    const onCreate = jest.fn().mockResolvedValue(undefined)
    render(
      <TaskQuickAdd
        calendar={calendars[0]}
        statusFilter="all"
        labelFilter={[]}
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
      body: expect.objectContaining({
        title: 'Buy milk',
        due: null,
        categories: [],
      }),
    })
  })

  it('uses the given calendar and the filtered labels', async () => {
    const onCreate = setup({
      calendar: calendars[1],
      labelFilter: ['CAL_MEETING', 'Home'],
    })
    await userEvent.type(
      screen.getByTestId('tasks-quick-add-input'),
      'X{Enter}'
    )
    await waitFor(() => expect(onCreate).toHaveBeenCalled())
    expect(onCreate.mock.calls[0][0].calendarKey).toBe('cal-2')
    expect(onCreate.mock.calls[0][0].body.categories).toEqual([
      'CAL_MEETING',
      'Home',
    ])
  })

  it('says which calendar the task goes to', () => {
    setup()
    expect(
      screen.getByTestId('tasks-quick-add-input')
    ).toHaveAccessibleDescription('quick_add.calendar.string:Personal')
  })

  it.each([
    ['me@example.org', 'Team'],
    ['jane@example.org', 'Team - jane@example.org'],
  ])('names the calendar of %s "%s"', (owner, name) => {
    setup({ calendar: { key: 'team', name: 'Team', owner } as Calendar })
    expect(screen.getByTestId('tasks-quick-add-calendar')).toHaveTextContent(
      name
    )
    expect(screen.getByTestId('tasks-quick-add-calendar')).toHaveAttribute(
      'title',
      `quick_add.calendar.string:${name}`
    )
  })

  it('ignores blank titles', async () => {
    const onCreate = setup()
    await userEvent.type(
      screen.getByTestId('tasks-quick-add-input'),
      '   {Enter}'
    )
    expect(onCreate).not.toHaveBeenCalled()
  })

  it('is hidden in the completed view and without a checked writable calendar', () => {
    const { rerender } = render(
      <TaskQuickAdd
        calendar={calendars[0]}
        statusFilter="completed"
        labelFilter={[]}
        onCreate={jest.fn()}
      />
    )
    expect(screen.queryByTestId('tasks-quick-add')).not.toBeInTheDocument()
    rerender(
      <TaskQuickAdd
        calendar={null}
        statusFilter="all"
        labelFilter={[]}
        onCreate={jest.fn()}
      />
    )
    expect(screen.queryByTestId('tasks-quick-add')).not.toBeInTheDocument()
  })
})
