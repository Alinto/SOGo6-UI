import type { CalendarViewMode } from '@/features/calendars/utils/calendar-view-mode'
import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface CalendarUiState {
  createEventRequested: boolean
  /** Day shown by the calendar page (ms), null when it is today. */
  shownDate: number | null
  /** View picked in this session, null: the one remembered on the device. */
  view: CalendarViewMode | null
}

const initialState: CalendarUiState = {
  createEventRequested: false,
  shownDate: null,
  view: null,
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
  },
})

export const {
  requestCreateEvent,
  clearCreateEventRequest,
  setShownDate,
  resetShownDate,
  setCalendarView,
} = calendarUiSlice.actions

export default calendarUiSlice.reducer
