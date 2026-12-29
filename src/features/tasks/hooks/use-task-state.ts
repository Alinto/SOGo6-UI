'use client'

import { useGetCalendarsQuery } from '@/features/calendars'
import { useCalendarVisibility } from '@/features/calendars/hooks/useCalendarVisibility'
import { isCalendarWritable } from '@/features/calendars/utils/is-calendar-writable'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { useTranslations } from 'next-intl'
import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import type { TaskEmptyVariant } from '../components/task-empty-state'
import {
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useUpdateTaskMutation,
} from '../store/tasks-api'
import {
  closeForm,
  openCreateForm,
  openEditForm,
  selectTasksUi,
  setSearchQuery,
  setSelectedTask,
  setStatusFilter,
} from '../store/tasks-ui-slice'
import type {
  Task,
  TaskDraft,
  TaskListFilter,
  TaskUpdateBody,
} from '../tasks-types'
import { pickTaskCalendar } from '../utils/task-calendar'
import { groupTasks, sortTasks } from '../utils/task-grouping'
import { taskHasAnyLabel } from '../utils/task-labels'
import {
  isActiveTask,
  isClosedStatusView,
  isMixedStatusView,
  isRecentlyCompleted,
  taskMatchesListFilter,
} from '../utils/task-list-filter'
import {
  getSubtaskProgressMap,
  hideNestedSubtasks,
} from '../utils/task-relations'
import { useTasksSource } from './use-tasks-source'

/** Would this closed task match the view if it were still open? */
function matchesViewIgnoringStatus(task: Task, filter: TaskListFilter) {
  if (filter === 'all') return true
  return taskMatchesListFilter({ ...task, status: 'needs_action' }, filter)
}

function completionBody(complete: boolean): TaskUpdateBody {
  return {
    status: complete ? 'completed' : 'needs_action',
    percent_complete: complete ? 100 : 0,
    completed_at: complete ? new Date().toISOString() : null,
  }
}

export function useTaskState() {
  const t = useTranslations('TASKS')
  const dispatch = useAppDispatch()
  const ui = useAppSelector(selectTasksUi)
  const {
    tasks: tasksSource,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useTasksSource()

  const { data: calendars = [], isLoading: calendarsLoading } =
    useGetCalendarsQuery()

  const writableCalendars = useMemo(
    () => calendars.filter(isCalendarWritable),
    [calendars]
  )

  // Calendar of a new task: a checked one, so the task stays in the list.
  const { isCalendarVisible } = useCalendarVisibility()
  const defaultTaskCalendar = useMemo(
    () => pickTaskCalendar(writableCalendars, isCalendarVisible),
    [isCalendarVisible, writableCalendars]
  )

  const [createTask] = useCreateTaskMutation()
  const [updateTask] = useUpdateTaskMutation()
  const [deleteTask] = useDeleteTaskMutation()

  const allTasks = useMemo(() => tasksSource ?? [], [tasksSource])

  const byCategory = useMemo(() => {
    if (ui.labelFilter.length === 0) return allTasks
    return allTasks.filter((task) => taskHasAnyLabel(task, ui.labelFilter))
  }, [allTasks, ui.labelFilter])

  const filteredTasks = useMemo(() => {
    const matching = byCategory.filter((task) =>
      taskMatchesListFilter(task, ui.statusFilter)
    )
    if (!isMixedStatusView(ui.statusFilter)) return matching
    // The board always has a Completed column, limited to recent tasks.
    const isBoard = ui.viewMode === 'board'
    if (!isBoard && !ui.showCompleted) return matching
    const closed = byCategory.filter(
      (task) =>
        task.status === 'completed' &&
        matchesViewIgnoringStatus(task, ui.statusFilter) &&
        (!isBoard || isRecentlyCompleted(task))
    )
    return [...matching, ...closed]
  }, [byCategory, ui.showCompleted, ui.statusFilter, ui.viewMode])

  /** Visible tasks, sorted; subtasks fold under a parent shown in the list. */
  const tasks = useMemo(
    () => sortTasks(hideNestedSubtasks(filteredTasks), ui.sortBy),
    [filteredTasks, ui.sortBy]
  )

  const groups = useMemo(() => {
    // Closed tasks would all land in one "Completed" date group.
    const groupBy =
      isClosedStatusView(ui.statusFilter) && ui.groupBy === 'date'
        ? 'none'
        : ui.groupBy
    return groupTasks(tasks, groupBy, { calendars })
  }, [calendars, tasks, ui.groupBy, ui.statusFilter])

  const subtaskProgress = useMemo(
    () => getSubtaskProgressMap(allTasks),
    [allTasks]
  )

  const openCount = useMemo(() => tasks.filter(isActiveTask).length, [tasks])

  const emptyVariant: TaskEmptyVariant = useMemo(() => {
    if (ui.searchQuery.trim().length >= 2) return 'search'
    if (ui.labelFilter.length > 0) return 'filtered'
    if (ui.statusFilter === 'all') {
      return allTasks.length > 0 ? 'all_done' : 'all'
    }
    return ui.statusFilter
  }, [allTasks.length, ui.searchQuery, ui.labelFilter.length, ui.statusFilter])

  const handleToggleComplete = useCallback(
    async (task: Task) => {
      const taskKey = task.key ?? task.id
      if (!taskKey) return

      const isNowComplete = task.status !== 'completed'
      await updateTask({
        taskKey,
        body: completionBody(isNowComplete),
        silentSuccess: true,
      }).unwrap()

      toast(
        isNowComplete
          ? t('toast.completed.string')
          : t('toast.reopened.string'),
        {
          description: task.title,
          action: {
            label: t('toast.undo.string'),
            onClick: () => {
              void updateTask({
                taskKey,
                body: {
                  status: task.status ?? 'needs_action',
                  percent_complete: task.percent_complete ?? 0,
                  completed_at: task.completed_at ?? null,
                },
                silentSuccess: true,
              })
            },
          },
        }
      )
    },
    [t, updateTask]
  )

  return {
    tasks,
    allTasks,
    groups,
    subtaskProgress,
    openCount,
    emptyVariant,
    isLoading,
    isFetching,
    isError,
    refetch,
    calendars,
    writableCalendars,
    defaultTaskCalendar,
    calendarsLoading,
    ui,
    handleToggleComplete,
    createTask,
    updateTask,
    deleteTask,
    openCreateForm: (draft?: TaskDraft) => dispatch(openCreateForm(draft)),
    openEditForm: (key: string) => dispatch(openEditForm(key)),
    openTask: (key: string | null) => dispatch(setSelectedTask(key)),
    closeForm: () => dispatch(closeForm()),
    setStatusFilter: (f: TaskListFilter) => dispatch(setStatusFilter(f)),
    setSearch: (q: string) => dispatch(setSearchQuery(q)),
  }
}
