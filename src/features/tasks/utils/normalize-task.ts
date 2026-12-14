import type { ApiTaskListResponse, Task, TaskRelation } from '../tasks-types'

/** Raw task payload from API (may include event-only fields). */
type RawTask = Omit<Partial<Task>, 'related_to'> & {
  date_due?: string | null
  date_end?: string | null
  related_to?: (TaskRelation | string)[] | null
}

function normalizeRelatedTo(
  related: RawTask['related_to']
): TaskRelation[] {
  if (!Array.isArray(related)) return []
  return related
    .map((item) => (typeof item === 'string' ? { uid: item } : item))
    .filter((item): item is TaskRelation => Boolean(item?.uid))
}

export function normalizeTask(raw: RawTask): Task {
  const key = raw.key ?? raw.id ?? undefined
  const calendarKey =
    raw.calendar_key ?? raw.calendar_id ?? undefined

  const due = raw.due ?? raw.date_due ?? raw.date_end ?? null
  const {
    date_end: _dateEnd,
    date_due: _dateDue,
    ...rest
  } = raw

  return {
    ...rest,
    key,
    id: key ?? raw.id ?? null,
    calendar_key: calendarKey,
    calendar_id: calendarKey ?? raw.calendar_id ?? null,
    title: raw.title ?? '',
    due,
    status: raw.status ?? 'needs_action',
    priority: raw.priority ?? 0,
    percent_complete: raw.percent_complete ?? null,
    categories: raw.categories ?? [],
    related_to: normalizeRelatedTo(raw.related_to),
    component_type: 'task',
  }
}

export function normalizeTasksList(
  response: ApiTaskListResponse | Task[] | { tasks: Task[] }
): Task[] {
  if (Array.isArray(response)) {
    return response.map(normalizeTask)
  }
  if ('tasks' in response && Array.isArray(response.tasks)) {
    return response.tasks.map(normalizeTask)
  }
  if ('data' in response && response.data?.tasks) {
    return response.data.tasks.map(normalizeTask)
  }
  return []
}
