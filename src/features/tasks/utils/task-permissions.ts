import type { Calendar } from '@/features/calendars/calendars-types'
import {
  findCalendarByRef,
  getEventPermissions,
} from '@/features/calendars/utils/event-permissions'
import { isCalendarWritable } from '@/features/calendars/utils/is-calendar-writable'
import type { Task } from '../tasks-types'

export interface TaskPermissions {
  /** Edit the task, complete it, move it to another status. */
  canModify: boolean
  /** Delete the task. */
  canDelete: boolean
}

/**
 * What the connected user may do with a task, from the rights of its
 * calendar, as for an event: modifying needs the `modify` level for the
 * task's classification, deleting needs `can_erase_objects`; a subscription
 * is read-only. A calendar not known (yet) grants everything: the server
 * still checks the rights.
 */
export function getTaskPermissions(
  task: Pick<Task, 'visibility'>,
  calendar: Calendar | undefined
): TaskPermissions {
  if (!calendar) return { canModify: true, canDelete: true }
  const { canModify, canDelete } = getEventPermissions(
    { visibility: task.visibility },
    calendar
  )
  return { canModify, canDelete }
}

/** Same as `getTaskPermissions`, the calendar being looked up in `calendars`. */
export function getTaskPermissionsIn(
  task: Task,
  calendars: Calendar[]
): TaskPermissions {
  return getTaskPermissions(
    task,
    findCalendarByRef(calendars, task.calendar_key ?? task.calendar_id)
  )
}

/**
 * Whether tasks can be added to a calendar (`can_create_objects`). As above,
 * a calendar not known (yet) allows it.
 */
export function canAddTaskTo(calendar: Calendar | undefined): boolean {
  return !calendar || isCalendarWritable(calendar)
}
