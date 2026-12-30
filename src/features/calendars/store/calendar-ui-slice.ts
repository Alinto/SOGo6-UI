import type { CalendarViewMode } from '@/features/calendars/utils/calendar-view-mode'
import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface CalendarUiState {
  createEventRequested: boolean
  /** Day shown by the calendar page (ms), null when it is today. */
  shownDate: number | null
  /** View picked in this session, null: the one remembered on the device. */
  view: CalendarViewMode | null
  /** Labels the events are filtered on (OR); empty: no filter. */
  labelFilter: string[]
}

const initialState: CalendarUiState = {
  createEventRequested: false,
  shownDate: null,
  view: null,
  labelFilter: [],
}

const calendarUiSlice = createSlice({
  name: 'calendarUi',
  initialState,
  reducers: {
    requestCreateEvent: (state) => {
      state.createEventRequested = true
    },
    clearCreateEventRequest: (state) => {
      state.createEventRequested = false
    },
    setShownDate: (state, action: PayloadAction<number>) => {
      state.shownDate = action.payload
    },
    resetShownDate: (state) => {
      state.shownDate = null
    },
    setCalendarView: (state, action: PayloadAction<CalendarViewMode>) => {
      state.view = action.payload
    },
    toggleLabelFilter: (state, action: PayloadAction<string>) => {
      const name = action.payload
      state.labelFilter = state.labelFilter.includes(name)
        ? state.labelFilter.filter((label) => label !== name)
        : [...state.labelFilter, name]
    },
    clearLabelFilter: (state) => {
      state.labelFilter = []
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
  },
})

export const {
  requestCreateEvent,
  clearCreateEventRequest,
  setShownDate,
  resetShownDate,
  setCalendarView,
  toggleLabelFilter,
  clearLabelFilter,
  retainLabelFilter,
} = calendarUiSlice.actions

export default calendarUiSlice.reducer
