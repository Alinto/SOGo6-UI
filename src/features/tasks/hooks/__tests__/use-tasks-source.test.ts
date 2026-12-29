import '@testing-library/jest-dom'
import { renderHook } from '@testing-library/react'

jest.mock('@/lib/redux/hooks', () => ({
  useAppSelector: jest.fn(),
}))

jest.mock('../../store/tasks-api', () => ({
  useGetTasksQuery: jest.fn(),
}))

import { useAppSelector } from '@/lib/redux/hooks'
import { useGetTasksQuery } from '../../store/tasks-api'
import { useTasksSource } from '../use-tasks-source'

const mockUseAppSelector = useAppSelector as unknown as jest.Mock
const mockUseGetTasksQuery = useGetTasksQuery as jest.Mock

describe('useTasksSource', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseAppSelector.mockReturnValue({ searchQuery: '' })
    mockUseGetTasksQuery.mockReturnValue({
      data: [{ id: 't1', title: 'Global' }],
      isLoading: false,
      isFetching: false,
      isError: false,
    })
  })

  it('lists the tasks of all calendars: the server keeps the checked ones', () => {
    const { result } = renderHook(() => useTasksSource())
    expect(mockUseGetTasksQuery).toHaveBeenCalledWith({ search: undefined })
    expect(result.current.tasks).toEqual([{ id: 't1', title: 'Global' }])
  })

  it('searches from 2 characters, trimmed', () => {
    mockUseAppSelector.mockReturnValue({ searchQuery: ' a ' })
    renderHook(() => useTasksSource())
    expect(mockUseGetTasksQuery).toHaveBeenLastCalledWith({ search: undefined })

    mockUseAppSelector.mockReturnValue({ searchQuery: ' milk ' })
    renderHook(() => useTasksSource())
    expect(mockUseGetTasksQuery).toHaveBeenLastCalledWith({ search: 'milk' })
  })

  it('reports the query error and its refetch', () => {
    const refetch = jest.fn()
    mockUseGetTasksQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isFetching: false,
      isError: true,
      refetch,
    })
    const { result } = renderHook(() => useTasksSource())
    expect(result.current.isError).toBe(true)
    result.current.refetch()
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
