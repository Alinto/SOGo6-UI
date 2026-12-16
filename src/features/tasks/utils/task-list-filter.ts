import { subDays } from 'date-fns'
import type { Task, TaskListFilter } from '../tasks-types'
import { isTaskDueToday, isTaskOverdue, isTaskUpcoming } from './task-due'

/** Days a completed task stays in the board's Completed column. */
export const BOARD_COMPLETED_DAYS = 7

export function isActiveTask(task: Task): boolean {
  return task.status !== 'completed' && task.status !== 'cancelled'
}

/**
 * Views that mix several statuses: the only ones where the board (one column
 * per status) and the "show completed" option make sense.
 */
export function isMixedStatusView(filter: TaskListFilter): boolean {
  return filter === 'all' || filter === 'today' || filter === 'upcoming'
}

/** Views of closed tasks, where grouping by due date says nothing. */
export function isClosedStatusView(filter: TaskListFilter): boolean {
  return filter === 'completed' || filter === 'cancelled'
}

/** Completed in the last BOARD_COMPLETED_DAYS days (or with no known date). */
export function isRecentlyCompleted(
  task: Task,
  now: Date = new Date()
): boolean {
  const date = task.completed_at ?? task.updated_at
  if (!date) return true
  return new Date(date) >= subDays(now, BOARD_COMPLETED_DAYS)
}

export function taskMatchesListFilter(
  task: Task,
  filter: TaskListFilter
): boolean {
  switch (filter) {
    case 'all':
      return isActiveTask(task)
    case 'today':
      return isTaskDueToday(task)
    case 'upcoming':
      return isTaskUpcoming(task)
    case 'overdue':
      return isTaskOverdue(task)
    case 'in_process':
    case 'completed':
    case 'cancelled':
      return task.status === filter
    default:
      return true
  }
}
