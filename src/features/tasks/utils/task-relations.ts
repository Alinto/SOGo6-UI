import type { Task, TaskRelation } from '../tasks-types'

/** Identifier other tasks point at in RELATED-TO (iCal UID, key as fallback). */
export function getTaskUid(task: Task): string | null {
  return task.uid ?? task.key ?? task.id ?? null
}

/** UID of the parent task, when this task is a subtask. */
export function getParentUid(task: Task): string | null {
  const relation = (task.related_to ?? []).find(
    (r) => !r.relation_type || r.relation_type === 'parent'
  )
  return relation?.uid ?? null
}

export function buildParentRelation(parentUid: string): TaskRelation[] {
  return [{ uid: parentUid, relation_type: 'parent' }]
}

/** Subtasks of `parent` found in `tasks`. */
export function getSubtasks(tasks: Task[], parent: Task): Task[] {
  const uid = getTaskUid(parent)
  if (!uid) return []
  return tasks.filter((t) => getParentUid(t) === uid)
}

export interface SubtaskProgress {
  done: number
  total: number
}

/** Map parent uid → subtask counts, for list badges. */
export function getSubtaskProgressMap(
  tasks: Task[]
): Map<string, SubtaskProgress> {
  const map = new Map<string, SubtaskProgress>()
  for (const task of tasks) {
    const parentUid = getParentUid(task)
    if (!parentUid) continue
    const entry = map.get(parentUid) ?? { done: 0, total: 0 }
    entry.total += 1
    if (task.status === 'completed') entry.done += 1
    map.set(parentUid, entry)
  }
  return map
}

/**
 * Hide subtasks whose parent is shown in the same list: they appear in the
 * parent's detail panel instead, and the parent shows a counter.
 */
export function hideNestedSubtasks(tasks: Task[]): Task[] {
  const visibleUids = new Set(
    tasks.map(getTaskUid).filter((uid): uid is string => Boolean(uid))
  )
  return tasks.filter((task) => {
    const parentUid = getParentUid(task)
    return !parentUid || !visibleUids.has(parentUid)
  })
}
