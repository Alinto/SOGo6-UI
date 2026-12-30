import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}))

import type { Calendar } from '@/features/calendars/calendars-types'
import { CalendarLabelsProvider } from '@/features/calendars/components/labels/calendar-labels-context'
import TaskBoard from '../task-board'

const calendars = [
  { key: 'cal-1', id: 'cal-1', name: 'Personal' },
] as unknown as Calendar[]

describe('TaskBoard', () => {
  it('cannot drag the card of a read-only shared calendar', () => {
    render(
      <TaskBoard
        tasks={[
          { id: 'a', key: 'a', title: 'Mine', calendar_key: 'cal-1' },
          { id: 'b', key: 'b', title: 'Theirs', calendar_key: 'cal-ro' },
        ]}
        calendars={
          [
            { key: 'cal-1', id: 'cal-1', name: 'Personal' },
            {
              key: 'cal-ro',
              id: 'cal-ro',
              name: 'Shared',
              source_type: 'shared',
              rights: {
                public: 'view-all',
                confidential: 'view-all',
                private: 'view-all',
                can_create_objects: false,
                can_erase_objects: false,
              },
            },
          ] as unknown as Calendar[]
        }
        onOpen={jest.fn()}
        onChangeStatus={jest.fn()}
      />
    )
    expect(screen.getByTestId('task-card-a')).toHaveAttribute(
      'aria-disabled',
      'false'
    )
    expect(screen.getByTestId('task-card-b')).toHaveAttribute(
      'aria-disabled',
      'true'
    )
  })

  it('shows the calendar as a color dot named after it, not as text', () => {
    render(
      <TaskBoard
        tasks={[
          {
            id: 'a',
            key: 'a',
            title: 'Todo',
            status: 'needs_action',
            calendar_key: 'cal-1',
          },
        ]}
        calendars={
          [
            { key: 'cal-1', id: 'cal-1', name: 'Personal', color: '#ff0000' },
          ] as unknown as Calendar[]
        }
        onOpen={jest.fn()}
        onChangeStatus={jest.fn()}
      />
    )
    const dot = screen.getByRole('img', { name: 'Personal' })
    expect(dot).toHaveAttribute('title', 'Personal')
    expect(dot).toHaveStyle({ backgroundColor: '#ff0000' })
    expect(screen.queryByText('Personal')).not.toBeInTheDocument()
    // Top left: before the title.
    expect(
      dot.compareDocumentPosition(screen.getByText('Todo')) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it('shows the labels of a card as colored badges', () => {
    render(
      <CalendarLabelsProvider
        labels={[{ name: 'CAL_MEETING', color: '#7367f0', is_default: true }]}
      >
        <TaskBoard
          tasks={[
            {
              id: 'a',
              key: 'a',
              title: 'Labelled',
              status: 'needs_action',
              categories: ['CAL_MEETING', 'Old'],
            },
          ]}
          calendars={calendars}
          onOpen={jest.fn()}
          onChangeStatus={jest.fn()}
        />
      </CalendarLabelsProvider>
    )
    const card = screen.getByTestId('task-card-a')
    const known = screen.getByText('labels.CAL_MEETING')
    expect(card).toContainElement(known)
    expect(known.querySelector('span')).toHaveStyle({
      backgroundColor: '#7367f0',
    })
    expect(screen.getByText('Old')).toHaveAttribute(
      'title',
      'labels.unknown.string'
    )
  })

  it('puts each task in the column of its status', () => {
    render(
      <TaskBoard
        tasks={[
          { id: 'a', key: 'a', title: 'Todo', status: 'needs_action' },
          {
            id: 'b',
            key: 'b',
            title: 'Doing',
            status: 'in_process',
            percent_complete: 30,
          },
          { id: 'c', key: 'c', title: 'Done', status: 'completed' },
          { id: 'd', key: 'd', title: 'Dropped', status: 'cancelled' },
        ]}
        calendars={calendars}
        onOpen={jest.fn()}
        onChangeStatus={jest.fn()}
      />
    )
    expect(
      screen.getByTestId('task-board-column-needs_action')
    ).toHaveTextContent('Todo')
    expect(
      screen.getByTestId('task-board-column-in_process')
    ).toHaveTextContent('Doing')
    const done = screen.getByTestId('task-board-column-completed')
    expect(done).toHaveTextContent('Done')
    expect(done).toHaveTextContent('Dropped')
  })

  it('shows a drop hint in empty columns and opens cards on click', async () => {
    const onOpen = jest.fn()
    render(
      <TaskBoard
        tasks={[{ id: 'a', key: 'a', title: 'Todo', status: 'needs_action' }]}
        calendars={calendars}
        onOpen={onOpen}
        onChangeStatus={jest.fn()}
      />
    )
    expect(screen.getAllByText('board.empty.string')).toHaveLength(2)
    await userEvent.click(screen.getByTestId('task-card-a'))
    expect(onOpen).toHaveBeenCalledWith('a')
  })

  it('opens a focused card with Enter, and names it after the task', async () => {
    const onOpen = jest.fn()
    render(
      <TaskBoard
        tasks={[{ id: 'a', key: 'a', title: 'Todo', status: 'needs_action' }]}
        calendars={calendars}
        onOpen={onOpen}
        onChangeStatus={jest.fn()}
      />
    )
    screen.getByRole('button', { name: 'Todo' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onOpen).toHaveBeenCalledWith('a')
  })
})
