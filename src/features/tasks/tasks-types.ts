import type {
  EventAttendee,
  EventReminder,
} from '@/features/calendars/calendars-types'

export type TaskStatus =
  | 'needs_action'
  | 'in_process'
  | 'completed'
  | 'cancelled'

/**
 * Views in the tasks sidebar (navigation). The first four show open tasks by
 * due date; in_process, completed and cancelled show one status each.
 */
export type TaskListFilter =
  | 'all'
  | 'today'
  | 'upcoming'
  | 'overdue'
  | 'in_process'
  | 'completed'
  | 'cancelled'

export type TaskVisibility = 'public' | 'private' | 'confidential'

/** RFC 5545 RELATED-TO. A subtask points at its parent with relation_type 'parent'. */
export interface TaskRelation {
  uid: string
  relation_type?: 'parent' | 'child' | 'sibling'
}

export type TaskSortBy = 'due' | 'priority' | 'title' | 'created'

export type TaskGroupBy = 'date' | 'priority' | 'calendar' | 'none'

export type TaskViewMode = 'list' | 'board'

/** Values a new task can be opened with (quick actions, "create task from mail"). */
export interface TaskDraft {
  title?: string
  description?: string | null
  due?: string | null
  calendarKey?: string | null
  parentUid?: string | null
}

export interface Task {
  key?: string
  id: string | null
  calendar_key?: string
  calendar_id?: string | null
  uid?: string
  title: string
  description?: string | null
  date_start?: string | null
  due?: string | null
  status?: TaskStatus
  visibility?: TaskVisibility
  priority?: number
  percent_complete?: number | null
  completed_at?: string | null
  categories?: string[]
  reminders?: EventReminder[]
  organizer?: EventAttendee | null
  attendees?: EventAttendee[]
  related_to?: TaskRelation[]
  component_type?: 'task'
  created_at?: string | null
  updated_at?: string | null
}

export type TaskCreateBody = {
  title: string
  description?: string | null
  date_start?: string | null
  due?: string | null
  status?: TaskStatus | null
  visibility?: TaskVisibility | null
  priority?: number
  percent_complete?: number | null
  completed_at?: string | null
  categories?: string[]
  reminders?: EventReminder[]
  organizer?: EventAttendee | null
  attendees?: EventAttendee[]
  related_to?: TaskRelation[]
}

export type TaskUpdateBody = Partial<TaskCreateBody>

export interface ApiTaskResponse {
  data: Task
  error_code: string
  error_msg: string
}

export interface ApiTaskListResponse {
  data: {
    tasks: Task[]
    total_count: number
  }
  error_code: string
  error_msg: string
}

export interface TaskQueryParams {
  start_date_time?: string
  end_date_time?: string
  search?: string
}
