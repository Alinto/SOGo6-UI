import type { TaskStatus, TaskUpdateBody } from '../tasks-types'
import { clampTaskProgress } from './task-progress'

/** Progress a task gets when it enters "in progress" with no progress yet. */
const DEFAULT_IN_PROGRESS_PERCENT = 10

/** Fields implied by a status change (progress, completion date). */
export function statusChangeBody(
  status: TaskStatus,
  currentProgress: number | null | undefined
): TaskUpdateBody {
  let percent = 0
  if (status === 'completed') percent = 100
  else if (status === 'in_process') {
    percent = clampTaskProgress(currentProgress || DEFAULT_IN_PROGRESS_PERCENT)
  }
  return {
    status,
    percent_complete: percent,
    completed_at: status === 'completed' ? new Date().toISOString() : null,
  }
}

/** Fields of a progress change: reaching 100% completes the task. */
export function progressChangeBody(progress: number): TaskUpdateBody {
  const percent = clampTaskProgress(progress)
  if (percent >= 100) return statusChangeBody('completed', percent)
  return { percent_complete: percent }
}
