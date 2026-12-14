import { addDays, differenceInCalendarDays, parseISO } from 'date-fns'
import type { Task, TaskGroupBy, TaskSortBy } from '../tasks-types'
import { getPriorityLevel, type PriorityLevel } from './task-priority'

export type TaskDateGroupId =
  | 'overdue'
  | 'today'
  | 'tomorrow'
  | 'this_week'
  | 'later'
  | 'no_date'
  | 'completed'

export interface TaskGroup {
  id: string
  /** Translation lookup hint; calendar groups carry their name in `label`. */
  kind: 'date' | 'priority' | 'calendar' | 'none'
  dateGroup?: TaskDateGroupId
  priority?: PriorityLevel
  label?: string
  color?: string
  tasks: Task[]
}

const DATE_GROUP_ORDER: TaskDateGroupId[] = [
  'overdue',
  'today',
  'tomorrow',
  'this_week',
  'later',
  'no_date',
  'completed',
]

const PRIORITY_ORDER: PriorityLevel[] = ['high', 'medium', 'low', 'none']

function parseTime(value: string | null | undefined): number | null {
  if (!value) return null
  const time = parseISO(value).getTime()
  return Number.isNaN(time) ? null : time
}

/** iCal priority: 1 is highest, 9 lowest, 0 none (sorted last). */
function priorityRank(task: Task): number {
  const p = task.priority ?? 0
  return p === 0 ? 10 : p
}

function compareNullableAsc(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a - b
}

export function sortTasks(tasks: Task[], sortBy: TaskSortBy): Task[] {
  const sorted = [...tasks]
  sorted.sort((a, b) => {
    let result = 0
    switch (sortBy) {
      case 'priority':
        result = priorityRank(a) - priorityRank(b)
        break
      case 'title':
        result = a.title.localeCompare(b.title)
        break
      case 'created':
        result = compareNullableAsc(
          parseTime(b.created_at),
          parseTime(a.created_at)
        )
        break
      case 'due':
      default:
        result = compareNullableAsc(parseTime(a.due), parseTime(b.due))
    }
    if (result !== 0) return result
    // Stable tie-breakers: due date, then priority, then title.
    return (
      compareNullableAsc(parseTime(a.due), parseTime(b.due)) ||
      priorityRank(a) - priorityRank(b) ||
      a.title.localeCompare(b.title)
    )
  })
  return sorted
}

export function getTaskDateGroup(
  task: Task,
  now: Date = new Date()
): TaskDateGroupId {
  if (task.status === 'completed' || task.status === 'cancelled') {
    return 'completed'
  }
  const time = parseTime(task.due)
  if (time === null) return 'no_date'
  const days = differenceInCalendarDays(new Date(time), now)
  if (days < 0) return 'overdue'
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (new Date(time) < addDays(now, 7)) return 'this_week'
  return 'later'
}

type CalendarLike = { key?: string; id?: string | null; name: string; color?: string }

export function groupTasks(
  tasks: Task[],
  groupBy: TaskGroupBy,
  options: { calendars?: CalendarLike[]; now?: Date } = {}
): TaskGroup[] {
  if (groupBy === 'none') {
    return tasks.length ? [{ id: 'all', kind: 'none', tasks }] : []
  }

  if (groupBy === 'date') {
    const buckets = new Map<TaskDateGroupId, Task[]>()
    for (const task of tasks) {
      const id = getTaskDateGroup(task, options.now)
      buckets.set(id, [...(buckets.get(id) ?? []), task])
    }
    return DATE_GROUP_ORDER.filter((id) => buckets.has(id)).map((id) => ({
      id,
      kind: 'date',
      dateGroup: id,
      tasks: buckets.get(id) ?? [],
    }))
  }

  if (groupBy === 'priority') {
    const buckets = new Map<PriorityLevel, Task[]>()
    for (const task of tasks) {
      const id = getPriorityLevel(task.priority)
      buckets.set(id, [...(buckets.get(id) ?? []), task])
    }
    return PRIORITY_ORDER.filter((id) => buckets.has(id)).map((id) => ({
      id,
      kind: 'priority',
      priority: id,
      tasks: buckets.get(id) ?? [],
    }))
  }

  // calendar
  const calendars = options.calendars ?? []
  const buckets = new Map<string, Task[]>()
  for (const task of tasks) {
    const id = task.calendar_key ?? task.calendar_id ?? ''
    buckets.set(id, [...(buckets.get(id) ?? []), task])
  }
  return [...buckets.entries()].map(([id, groupTasksList]) => {
    const calendar = calendars.find((c) => (c.key ?? c.id) === id)
    return {
      id: `calendar-${id}`,
      kind: 'calendar' as const,
      label: calendar?.name ?? id,
      color: calendar?.color,
      tasks: groupTasksList,
    }
  })
}
