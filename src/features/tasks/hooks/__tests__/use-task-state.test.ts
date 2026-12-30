import '@testing-library/jest-dom'
import { act, renderHook, waitFor } from '@testing-library/react'

const mockDispatch = jest.fn()
const mockUpdateTask = jest.fn()

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: jest.fn(),
}))

jest.mock('@/features/calendars', () => ({
  useGetCalendarsQuery: jest.fn(),
}))

let mockHiddenCalendars = new Set<string>()
jest.mock('@/features/calendars/hooks/useCalendarVisibility', () => ({
  useCalendarVisibility: () => ({
    isCalendarVisible: (ref: string) => !mockHiddenCalendars.has(ref),
  }),
}))

jest.mock('../use-tasks-source', () => ({
  useTasksSource: jest.fn(),
}))

jest.mock('../../store/tasks-api', () => ({
  useCreateTaskMutation: jest.fn(() => [jest.fn()]),
  useUpdateTaskMutation: jest.fn(() => [mockUpdateTask]),
  useDeleteTaskMutation: jest.fn(() => [jest.fn()]),
}))

import { useGetCalendarsQuery } from '@/features/calendars'
import { useAppSelector } from '@/lib/redux/hooks'
import { useTaskState } from '../use-task-state'
import { useTasksSource } from '../use-tasks-source'

const mockUseAppSelector = useAppSelector as jest.Mock
const mockUseGetCalendarsQuery = useGetCalendarsQuery as jest.Mock
const mockUseTasksSource = useTasksSource as jest.Mock

describe('useTaskState', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseAppSelector.mockReturnValue({
      statusFilter: 'all',
      searchQuery: '',
      labelFilter: [],
      isFormOpen: false,
      editingTaskKey: null,
    })
    mockUseTasksSource.mockReturnValue({
      tasks: [
        { id: 't1', title: 'Open', status: 'needs_action' },
        { id: 't2', title: 'Done', status: 'completed' },
      ],
      isLoading: false,
      isFetching: false,
    })
    mockUseGetCalendarsQuery.mockReturnValue({
      data: [
        {
          key: 'cal-1',
          id: 'cal-1',
          name: 'Personal',
          source_type: 'personal',
        },
      ],
      isLoading: false,
    })
    mockUpdateTask.mockReturnValue({ unwrap: jest.fn().mockResolvedValue({}) })
  })

  describe('default calendar of a new task', () => {
    const calendarsData = [
      { key: 'cal-1', id: 'cal-1', name: 'Personal', is_default: false },
      { key: 'cal-2', id: 'cal-2', name: 'Work', is_default: true },
    ]

    afterEach(() => {
      mockHiddenCalendars = new Set()
    })

    it('is the default calendar when it is checked', () => {
      mockUseGetCalendarsQuery.mockReturnValue({
        data: calendarsData,
        isLoading: false,
      })
      const { result } = renderHook(() => useTaskState())
      expect(result.current.defaultTaskCalendar?.key).toBe('cal-2')
    })

    it('is another checked calendar when the default one is unchecked', () => {
      mockHiddenCalendars = new Set(['cal-2'])
      mockUseGetCalendarsQuery.mockReturnValue({
        data: calendarsData,
        isLoading: false,
      })
      const { result } = renderHook(() => useTaskState())
      expect(result.current.defaultTaskCalendar?.key).toBe('cal-1')
    })

    it('is one of the user calendars before a shared one', () => {
      const shared = {
        key: 'shared',
        id: 'shared',
        name: 'Theirs',
        source_type: 'shared',
        is_default: true,
      }
      mockUseGetCalendarsQuery.mockReturnValue({
        data: [shared, ...calendarsData],
        isLoading: false,
      })
      const { result, rerender } = renderHook(() => useTaskState())
      expect(result.current.defaultTaskCalendar?.key).toBe('cal-2')

      mockHiddenCalendars = new Set(['cal-1', 'cal-2'])
      rerender()
      expect(result.current.defaultTaskCalendar?.key).toBe('shared')
    })

    it('is none when no calendar is checked', () => {
      mockHiddenCalendars = new Set(['cal-1', 'cal-2'])
      mockUseGetCalendarsQuery.mockReturnValue({
        data: calendarsData,
        isLoading: false,
      })
      const { result } = renderHook(() => useTaskState())
      expect(result.current.defaultTaskCalendar).toBeNull()
    })
  })

  describe('label filter', () => {
    const labelled = [
      {
        id: 't1',
        title: 'Meeting',
        status: 'needs_action',
        categories: ['CAL_MEETING'],
      },
      {
        id: 't2',
        title: 'Summer',
        status: 'needs_action',
        categories: [' Été '],
      },
      { id: 't3', title: 'None', status: 'needs_action' },
    ]

    const withFilter = (labelFilter: string[]) => {
      mockUseAppSelector.mockReturnValue({
        statusFilter: 'all',
        searchQuery: '',
        labelFilter,
        isFormOpen: false,
        editingTaskKey: null,
      })
      mockUseTasksSource.mockReturnValue({
        tasks: labelled,
        isLoading: false,
        isFetching: false,
      })
      return renderHook(() => useTaskState()).result.current
    }

    it('keeps every task without a label filter', () => {
      expect(withFilter([]).tasks).toHaveLength(3)
    })

    it('keeps the tasks having any checked label, without case or accents', () => {
      const state = withFilter(['cal_meeting', 'ete'])
      expect(state.tasks.map((task) => task.title).sort()).toEqual([
        'Meeting',
        'Summer',
      ])
    })

    it('tells the list is filtered when nothing matches', () => {
      const state = withFilter(['Unknown'])
      expect(state.tasks).toEqual([])
      expect(state.emptyVariant).toBe('filtered')
    })
  })

  describe('initial state', () => {
    it('filters tasks by status filter', () => {
      mockUseAppSelector.mockReturnValue({
        statusFilter: 'completed',
        searchQuery: '',
        labelFilter: [],
        isFormOpen: false,
        editingTaskKey: null,
      })
      const { result } = renderHook(() => useTaskState())
      expect(result.current.tasks).toHaveLength(1)
      expect(result.current.tasks[0].title).toBe('Done')
    })

    it('shows only recently completed tasks on the board', () => {
      mockUseAppSelector.mockReturnValue({
        statusFilter: 'all',
        viewMode: 'board',
        searchQuery: '',
        labelFilter: [],
        isFormOpen: false,
        editingTaskKey: null,
      })
      mockUseTasksSource.mockReturnValue({
        tasks: [
          { id: 't1', title: 'Open', status: 'needs_action' },
          {
            id: 't2',
            title: 'Done today',
            status: 'completed',
            completed_at: new Date().toISOString(),
          },
          {
            id: 't3',
            title: 'Done long ago',
            status: 'completed',
            completed_at: '2020-01-01T00:00:00.000Z',
          },
          { id: 't4', title: 'Dropped', status: 'cancelled' },
        ],
        isLoading: false,
        isFetching: false,
      })
      const { result } = renderHook(() => useTaskState())
      expect(result.current.tasks.map((task) => task.title).sort()).toEqual([
        'Done today',
        'Open',
      ])
    })

    it('shows only the status of a status view, whatever the view mode', () => {
      mockUseAppSelector.mockReturnValue({
        statusFilter: 'cancelled',
        viewMode: 'board',
        searchQuery: '',
        labelFilter: [],
        isFormOpen: false,
        editingTaskKey: null,
      })
      mockUseTasksSource.mockReturnValue({
        tasks: [
          { id: 't1', title: 'Open', status: 'needs_action' },
          { id: 't2', title: 'Done', status: 'completed' },
          { id: 't3', title: 'Dropped', status: 'cancelled' },
        ],
        isLoading: false,
        isFetching: false,
      })
      const { result } = renderHook(() => useTaskState())
      expect(result.current.tasks.map((task) => task.title)).toEqual([
        'Dropped',
      ])
      expect(result.current.emptyVariant).toBe('cancelled')
    })

    it('offers shared calendars only with the right to create in them', () => {
      mockUseGetCalendarsQuery.mockReturnValue({
        data: [
          { key: 'mine', id: 'mine', name: 'Mine', source_type: 'personal' },
          {
            key: 'shared-rw',
            id: 'shared-rw',
            name: 'Shared editable',
            source_type: 'shared',
            rights: { can_create_objects: true },
          },
          {
            key: 'shared-ro',
            id: 'shared-ro',
            name: 'Shared read-only',
            source_type: 'shared',
            rights: { can_create_objects: false },
          },
          {
            key: 'sub',
            id: 'sub',
            name: 'Subscription',
            source_type: 'subscription',
          },
        ],
        isLoading: false,
      })
      const { result } = renderHook(() => useTaskState())
      expect(
        result.current.writableCalendars.map((calendar) => calendar.key)
      ).toEqual(['mine', 'shared-rw'])
    })

    it('exposes writable calendars', () => {
      const { result } = renderHook(() => useTaskState())
      expect(result.current.writableCalendars).toHaveLength(1)
    })
  })

  describe('handleToggleComplete', () => {
    it('updates task to completed', async () => {
      const { result } = renderHook(() => useTaskState())
      await act(async () => {
        await result.current.handleToggleComplete({
          id: 't1',
          key: 't1',
          title: 'Open',
          status: 'needs_action',
        })
      })
      await waitFor(() => {
        expect(mockUpdateTask).toHaveBeenCalledWith(
          expect.objectContaining({
            taskKey: 't1',
            body: expect.objectContaining({ status: 'completed' }),
            silentSuccess: true,
          })
        )
      })
    })
  })

  describe('integration', () => {
    it('dispatches openCreateForm', () => {
      const { result } = renderHook(() => useTaskState())
      act(() => {
        result.current.openCreateForm()
      })
      expect(mockDispatch).toHaveBeenCalled()
    })
  })
})
