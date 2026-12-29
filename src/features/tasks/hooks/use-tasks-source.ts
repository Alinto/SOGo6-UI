'use client'

import { useAppSelector } from '@/lib/redux/hooks'
import { useGetTasksQuery } from '../store/tasks-api'
import { selectTasksUi } from '../store/tasks-ui-slice'

/**
 * Task list of the user's calendars (same source as useTaskState). The server
 * only returns the tasks of the calendars checked in the sidebar (`display`
 * folder preference, shared with the calendar view); a change of these
 * preferences refetches the list.
 */
export function useTasksSource() {
  const { searchQuery } = useAppSelector(selectTasksUi)

  const searchParam =
    searchQuery.trim().length >= 2 ? searchQuery.trim() : undefined

  const query = useGetTasksQuery({ search: searchParam })

  return {
    tasks: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  }
}
