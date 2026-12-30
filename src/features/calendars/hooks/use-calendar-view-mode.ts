'use client'

import { setCalendarView } from '@/features/calendars/store/calendar-ui-slice'
import {
  readStoredView,
  storeView,
} from '@/features/calendars/utils/calendar-storage'
import type { CalendarViewMode } from '@/features/calendars/utils/calendar-view-mode'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { useCallback, useSyncExternalStore } from 'react'
import { Views } from 'react-big-calendar'

const subscribe = () => () => {}
const serverSnapshot = () => null

/** View shown: the one picked, else the last one used on this device. */
export function useCalendarViewMode(): [
  CalendarViewMode,
  (view: CalendarViewMode) => void,
] {
  const dispatch = useAppDispatch()
  const picked = useAppSelector((state) => state.calendarUi.view)
  const stored = useSyncExternalStore(subscribe, readStoredView, serverSnapshot)

  const setView = useCallback(
    (view: CalendarViewMode) => {
      storeView(view)
      dispatch(setCalendarView(view))
    },
    [dispatch]
  )

  return [picked ?? stored ?? Views.WEEK, setView]
}
