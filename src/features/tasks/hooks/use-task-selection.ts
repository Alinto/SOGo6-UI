'use client'

import type { Calendar } from '@/features/calendars/calendars-types'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { useCallback, useMemo } from 'react'
import {
  useDeleteTaskMutation,
  useUpdateTaskMutation,
} from '../store/tasks-api'
import {
  enterSelectionMode,
  exitSelectionMode,
  selectTasksUi,
  setSelectedTaskKeys,
  toggleTaskSelection,
} from '../store/tasks-ui-slice'
import type { Task } from '../tasks-types'
import { getTaskPermissionsIn } from '../utils/task-permissions'

function getTaskKey(task: Task): string {
  return task.key ?? task.id ?? ''
}

/**
 * Selection of the task list and its bulk actions. Only the tasks still in the
 * list count as selected: one hidden since it was checked (search, calendar
 * unchecked) is neither counted nor changed. Each action applies to the
 * selected tasks the calendar rights allow it on.
 */
export function useTaskSelection(tasks: Task[], calendars: Calendar[]) {
  const dispatch = useAppDispatch()
  const { selectionMode, selectedTaskKeys: checkedTaskKeys } =
    useAppSelector(selectTasksUi)

  const [updateTask] = useUpdateTaskMutation()
  const [deleteTask] = useDeleteTaskMutation()

  const visibleTaskKeys = useMemo(
    () => tasks.map(getTaskKey).filter(Boolean),
    [tasks]
  )

  const selectedTasks = useMemo(
    () => tasks.filter((task) => checkedTaskKeys.includes(getTaskKey(task))),
    [tasks, checkedTaskKeys]
  )
  const selectedTaskKeys = useMemo(
    () => selectedTasks.map(getTaskKey).filter(Boolean),
    [selectedTasks]
  )
  const modifiableTasks = useMemo(
    () =>
      selectedTasks.filter(
        (task) => getTaskPermissionsIn(task, calendars).canModify
      ),
    [calendars, selectedTasks]
  )
  const deletableTasks = useMemo(
    () =>
      selectedTasks.filter(
        (task) => getTaskPermissionsIn(task, calendars).canDelete
      ),
    [calendars, selectedTasks]
  )

  const allSelected =
    visibleTaskKeys.length > 0 &&
    selectedTaskKeys.length === visibleTaskKeys.length

  const someSelected = selectedTaskKeys.length > 0 && !allSelected

  const bulkActionIsReopen = useMemo(() => {
    return (
      modifiableTasks.length > 0 &&
      modifiableTasks.every((task) => task.status === 'completed')
    )
  }, [modifiableTasks])

  const handleEnterSelectionMode = useCallback(() => {
    dispatch(enterSelectionMode())
  }, [dispatch])

  const handleExitSelectionMode = useCallback(() => {
    dispatch(exitSelectionMode())
  }, [dispatch])

  const handleToggleTaskSelection = useCallback(
    (taskKey: string) => {
      dispatch(toggleTaskSelection(taskKey))
    },
    [dispatch]
  )

  const handleSelectAll = useCallback(
    (checked: boolean | 'indeterminate') => {
      if (checked === true) {
        dispatch(setSelectedTaskKeys(visibleTaskKeys))
        return
      }
      dispatch(setSelectedTaskKeys([]))
    },
    [dispatch, visibleTaskKeys]
  )

  const handleBulkComplete = useCallback(async () => {
    if (modifiableTasks.length === 0) return

    await Promise.all(
      modifiableTasks.map((task) => {
        const taskKey = getTaskKey(task)
        if (!taskKey) return Promise.resolve()

        if (bulkActionIsReopen) {
          return updateTask({
            taskKey,
            body: {
              status: 'needs_action',
              percent_complete: 0,
              completed_at: null,
            },
            silentSuccess: true,
          }).unwrap()
        }

        if (task.status === 'completed') {
          return Promise.resolve()
        }

        return updateTask({
          taskKey,
          body: {
            status: 'completed',
            percent_complete: 100,
            completed_at: new Date().toISOString(),
          },
          silentSuccess: true,
        }).unwrap()
      })
    )

    dispatch(exitSelectionMode())
  }, [bulkActionIsReopen, dispatch, modifiableTasks, updateTask])

  const handleBulkDelete = useCallback(async () => {
    if (deletableTasks.length === 0) return

    await Promise.all(
      deletableTasks.map((task) => deleteTask(getTaskKey(task)).unwrap())
    )

    dispatch(exitSelectionMode())
  }, [deletableTasks, deleteTask, dispatch])

  return {
    selectionMode,
    selectedTaskKeys,
    allSelected,
    someSelected,
    bulkActionIsReopen,
    /** Selected tasks the user may complete or reopen. */
    modifiableCount: modifiableTasks.length,
    /** Selected tasks the user may delete. */
    deletableCount: deletableTasks.length,
    handleEnterSelectionMode,
    handleExitSelectionMode,
    handleToggleTaskSelection,
    handleSelectAll,
    handleBulkComplete,
    handleBulkDelete,
  }
}
