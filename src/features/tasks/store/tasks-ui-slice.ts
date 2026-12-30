import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type {
  TaskDraft,
  TaskGroupBy,
  TaskListFilter,
  TaskSortBy,
  TaskViewMode,
} from '../tasks-types'

export interface TasksUiState {
  selectedTaskKey: string | null
  statusFilter: TaskListFilter
  searchQuery: string
  isFormOpen: boolean
  editingTaskKey: string | null
  selectionMode: boolean
  selectedTaskKeys: string[]
  /**
   * Labels (iCal CATEGORIES values, calendar labels of the preferences) the
   * list is filtered on: a task having any of them is shown.
   */
  labelFilter: string[]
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
  statusFilter: 'all',
  searchQuery: '',
  isFormOpen: false,
  editingTaskKey: null,
  selectionMode: false,
  selectedTaskKeys: [],
  labelFilter: [],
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
    toggleLabelFilter: (state, action: PayloadAction<string>) => {
      const name = action.payload
      state.labelFilter = state.labelFilter.includes(name)
        ? state.labelFilter.filter((label) => label !== name)
        : [...state.labelFilter, name]
      clearSelectionState(state)
    },
    clearLabelFilter: (state) => {
      state.labelFilter = []
      clearSelectionState(state)
    },
    /**
     * Keeps only the filtered labels that still exist (compared without
     * case): a label removed from the preferences can no longer be unchecked.
     */
    retainLabelFilter: (state, action: PayloadAction<string[]>) => {
      const existing = new Set(action.payload.map((name) => name.toLowerCase()))
      const kept = state.labelFilter.filter((name) =>
        existing.has(name.toLowerCase())
      )
      if (kept.length !== state.labelFilter.length) state.labelFilter = kept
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
  toggleLabelFilter,
  clearLabelFilter,
  retainLabelFilter,
  setSortBy,
  setGroupBy,
  setViewMode,
  setShowCompleted,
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

export const selectTasksUi = (state: { tasksUi: TasksUiState }) => state.tasksUi

export default tasksUiSlice.reducer
