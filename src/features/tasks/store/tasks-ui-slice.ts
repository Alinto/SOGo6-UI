import type {
  TaskDraft,
  TaskGroupBy,
  TaskListFilter,
  TaskSortBy,
  TaskViewMode,
} from '../tasks-types'
import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export interface TasksUiState {
  selectedTaskKey: string | null
  selectedCalendarKey: string | null
  statusFilter: TaskListFilter
  searchQuery: string
  isFormOpen: boolean
  editingTaskKey: string | null
  selectionMode: boolean
  selectedTaskKeys: string[]
  /** Label (iCal CATEGORIES value) the list is filtered on. */
  selectedCategory: string | null
  sortBy: TaskSortBy
  groupBy: TaskGroupBy
  viewMode: TaskViewMode
  /** Show completed tasks at the bottom of the open-task views. */
  showCompleted: boolean
  /** Prefill for the create form (quick actions, create from mail). */
  draft: TaskDraft | null
}

const initialState: TasksUiState = {
  selectedTaskKey: null,
  selectedCalendarKey: null,
  statusFilter: 'all',
  searchQuery: '',
  isFormOpen: false,
  editingTaskKey: null,
  selectionMode: false,
  selectedTaskKeys: [],
  selectedCategory: null,
  sortBy: 'due',
  groupBy: 'date',
  viewMode: 'list',
  showCompleted: false,
  draft: null,
}

function clearSelectionState(state: TasksUiState) {
  state.selectionMode = false
  state.selectedTaskKeys = []
}

const tasksUiSlice = createSlice({
  name: 'tasksUi',
  initialState,
  reducers: {
    /** Open (key) or close (null) the task detail panel. */
    setSelectedTask: (state, action: PayloadAction<string | null>) => {
      state.selectedTaskKey = action.payload
    },
    setCategoryFilter: (state, action: PayloadAction<string | null>) => {
      state.selectedCategory = action.payload
      clearSelectionState(state)
    },
    setSortBy: (state, action: PayloadAction<TaskSortBy>) => {
      state.sortBy = action.payload
    },
    setGroupBy: (state, action: PayloadAction<TaskGroupBy>) => {
      state.groupBy = action.payload
    },
    setViewMode: (state, action: PayloadAction<TaskViewMode>) => {
      state.viewMode = action.payload
      clearSelectionState(state)
    },
    setShowCompleted: (state, action: PayloadAction<boolean>) => {
      state.showCompleted = action.payload
    },
    setCalendarFilter: (state, action: PayloadAction<string | null>) => {
      state.selectedCalendarKey = action.payload
      clearSelectionState(state)
    },
    setStatusFilter: (state, action: PayloadAction<TaskListFilter>) => {
      state.statusFilter = action.payload
      clearSelectionState(state)
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload
    },
    openCreateForm: (state, action: PayloadAction<TaskDraft | undefined>) => {
      state.isFormOpen = true
      state.editingTaskKey = null
      state.draft = action.payload ?? null
      clearSelectionState(state)
    },
    openEditForm: (state, action: PayloadAction<string>) => {
      state.isFormOpen = true
      state.editingTaskKey = action.payload
      clearSelectionState(state)
    },
    closeForm: (state) => {
      state.isFormOpen = false
      state.editingTaskKey = null
      state.draft = null
    },
    enterSelectionMode: (state) => {
      state.selectionMode = true
      state.selectedTaskKeys = []
    },
    exitSelectionMode: (state) => {
      clearSelectionState(state)
    },
    toggleTaskSelection: (state, action: PayloadAction<string>) => {
      if (!state.selectionMode) return
      const key = action.payload
      const index = state.selectedTaskKeys.indexOf(key)
      if (index === -1) {
        state.selectedTaskKeys.push(key)
      } else {
        state.selectedTaskKeys.splice(index, 1)
      }
    },
    setSelectedTaskKeys: (state, action: PayloadAction<string[]>) => {
      state.selectedTaskKeys = action.payload
    },
  },
})

export const {
  setSelectedTask,
  setCategoryFilter,
  setSortBy,
  setGroupBy,
  setViewMode,
  setShowCompleted,
  setCalendarFilter,
  setStatusFilter,
  setSearchQuery,
  openCreateForm,
  openEditForm,
  closeForm,
  enterSelectionMode,
  exitSelectionMode,
  toggleTaskSelection,
  setSelectedTaskKeys,
} = tasksUiSlice.actions

export const selectTasksUi = (state: { tasksUi: TasksUiState }) =>
  state.tasksUi

export default tasksUiSlice.reducer
