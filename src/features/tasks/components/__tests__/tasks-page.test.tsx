import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
const mockUseTaskState = jest.fn()

jest.mock('../../hooks/use-task-state', () => ({
  useTaskState: () => mockUseTaskState(),
}))

const mockUseTaskSelection = jest.fn()

jest.mock('../../hooks/use-task-selection', () => ({
  useTaskSelection: (...args: unknown[]) => mockUseTaskSelection(...args),
}))

jest.mock('../task-selection-toolbar', () => ({
  __esModule: true,
  default: () => <div data-testid="task-selection-toolbar" />,
}))

const mockTaskListProps = jest.fn()
jest.mock('../task-list', () => ({
  __esModule: true,
  default: (props: Record<string, unknown>) => {
    mockTaskListProps(props)
    return <div data-testid="task-list" />
  },
}))

jest.mock('@/components/ui/alert-dialog', () => ({
  AlertDialog: ({
    children,
    open,
  }: {
    children: React.ReactNode
    open?: boolean
  }) => (open ? <div data-testid="delete-dialog">{children}</div> : null),
  AlertDialogContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  AlertDialogHeader: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  AlertDialogFooter: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  AlertDialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2>{children}</h2>
  ),
  AlertDialogDescription: ({ children }: { children: React.ReactNode }) => (
    <p>{children}</p>
  ),
  AlertDialogCancel: ({ children }: { children: React.ReactNode }) => (
    <button type="button">{children}</button>
  ),
  AlertDialogAction: ({
    children,
    onClick,
  }: {
    children: React.ReactNode
    onClick?: () => void
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}))

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/hooks/useMediaQuery', () => ({ useMediaQuery: () => true }))

jest.mock('@/features/calendars/hooks/use-calendar-label-options', () => ({
  useCalendarLabelOptions: () => ({ labels: [], isLoaded: true }),
}))

jest.mock('../tasks-toolbar', () => ({
  __esModule: true,
  default: ({ title }: { title: string }) => (
    <div data-testid="tasks-toolbar">{title}</div>
  ),
}))

jest.mock('../task-quick-add', () => ({
  __esModule: true,
  TASK_QUICK_ADD_INPUT_ID: 'tasks-quick-add-input',
  default: () => <div data-testid="tasks-quick-add" />,
}))

jest.mock('../task-board', () => ({
  __esModule: true,
  default: () => <div data-testid="task-board" />,
}))

jest.mock('../task-detail-panel', () => ({
  __esModule: true,
  default: ({ taskKey }: { taskKey: string }) => (
    <div data-testid="task-detail-panel">{taskKey}</div>
  ),
}))

import TasksPage from '../tasks-page'

describe('TasksPage', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseTaskState.mockReturnValue({
      tasks: [],
      allTasks: [],
      groups: [],
      subtaskProgress: new Map(),
      openCount: 0,
      emptyVariant: 'all',
      isLoading: false,
      calendars: [],
      defaultTaskCalendar: null,
      ui: {
        statusFilter: 'all',
        selectedTaskKey: null,
        labelFilter: [],
        sortBy: 'due',
        groupBy: 'date',
        viewMode: 'list',
        showCompleted: false,
        draft: null,
        searchQuery: '',
        isFormOpen: false,
        editingTaskKey: null,
        selectionMode: false,
        selectedTaskKeys: [],
      },
      handleToggleComplete: jest.fn(),
      createTask: jest.fn(),
      updateTask: jest.fn(),
      deleteTask: jest
        .fn()
        .mockReturnValue({ unwrap: jest.fn().mockResolvedValue(undefined) }),
      openCreateForm: jest.fn(),
      openEditForm: jest.fn(),
      openTask: jest.fn(),
      closeForm: jest.fn(),
    })
    mockUseTaskSelection.mockReturnValue({
      selectionMode: false,
      selectedTaskKeys: [],
      allSelected: false,
      someSelected: false,
      bulkActionIsReopen: false,
      modifiableCount: 0,
      deletableCount: 0,
      handleEnterSelectionMode: jest.fn(),
      handleExitSelectionMode: jest.fn(),
      handleToggleTaskSelection: jest.fn(),
      handleSelectAll: jest.fn(),
      handleBulkComplete: jest.fn(),
      handleBulkDelete: jest.fn(),
    })
  })

  describe('basic rendering', () => {
    it('renders the view title, quick add and list', () => {
      render(<TasksPage />)
      expect(screen.getByTestId('tasks-page')).toBeInTheDocument()
      expect(screen.getByTestId('tasks-toolbar')).toHaveTextContent(
        'sidebar.smart_views.all.string'
      )
      expect(screen.getByTestId('tasks-quick-add')).toBeInTheDocument()
      expect(screen.getByTestId('task-list')).toBeInTheDocument()
      expect(screen.queryByTestId('task-detail-panel')).not.toBeInTheDocument()
    })

    it('shows the detail panel of the open task', () => {
      const state = mockUseTaskState()
      mockUseTaskState.mockReturnValue({
        ...state,
        ui: { ...state.ui, selectedTaskKey: 't1' },
      })
      render(<TasksPage />)
      expect(screen.getByTestId('task-detail-panel')).toHaveTextContent('t1')
    })

    it('renders the board in board mode', () => {
      const state = mockUseTaskState()
      mockUseTaskState.mockReturnValue({
        ...state,
        tasks: [{ key: 't1', id: 't1', title: 'A' }],
        ui: { ...state.ui, viewMode: 'board' },
      })
      render(<TasksPage />)
      expect(screen.getByTestId('task-board')).toBeInTheDocument()
      expect(screen.queryByTestId('task-list')).not.toBeInTheDocument()
    })

    it('opens a task when the list asks to edit it', () => {
      const state = mockUseTaskState()
      render(<TasksPage />)
      const props = mockTaskListProps.mock.calls.at(-1)?.[0] as {
        onEdit: (key: string) => void
      }
      props.onEdit('t9')
      expect(state.openTask).toHaveBeenCalledWith('t9')
    })
  })

  describe('open task no longer in the list', () => {
    const openMissingTask = (state: Record<string, unknown>) => {
      const base = mockUseTaskState()
      mockUseTaskState.mockReturnValue({
        ...base,
        ...state,
        ui: { ...base.ui, selectedTaskKey: 't1' },
      })
      render(<TasksPage />)
      return base.openTask as jest.Mock
    }

    it('closes its panel', () => {
      expect(openMissingTask({ isFetching: false })).toHaveBeenCalledWith(null)
    })

    it.each([['isLoading'], ['isFetching'], ['isError']])(
      'keeps it open while the list is not known (%s)',
      (flag) => {
        expect(openMissingTask({ [flag]: true })).not.toHaveBeenCalled()
      }
    )
  })

  it.each([
    ['modify', 1],
    ['view-all', 0],
  ])(
    'completes the open task with "x" following its rights (%s)',
    (level, calls) => {
      const base = mockUseTaskState()
      mockUseTaskState.mockReturnValue({
        ...base,
        allTasks: [{ key: 't1', id: 't1', title: 'A', calendar_key: 'shared' }],
        calendars: [
          {
            key: 'shared',
            name: 'Shared',
            source_type: 'shared',
            rights: {
              public: level,
              can_create_objects: false,
              can_erase_objects: false,
            },
          },
        ],
        ui: { ...base.ui, selectedTaskKey: 't1' },
      })
      render(<TasksPage />)
      fireEvent.keyDown(document.body, { key: 'x' })
      expect(base.handleToggleComplete).toHaveBeenCalledTimes(calls)
    }
  )

  it('passes the load error and retry to the task list', () => {
    const refetch = jest.fn()
    mockUseTaskState.mockReturnValue({
      ...mockUseTaskState(),
      isError: true,
      refetch,
    })
    render(<TasksPage />)

    expect(mockTaskListProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ isError: true, onRetry: refetch })
    )
  })
})
