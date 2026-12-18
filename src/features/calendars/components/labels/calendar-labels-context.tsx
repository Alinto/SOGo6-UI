'use client'

import { createContext, useContext, type ReactNode } from 'react'
import type { CalendarTag } from '../../calendars-types'

/**
 * Labels defined in the user preferences, shared with every event of a view
 * so each event does not read the preferences itself. Without a provider no
 * label is known: the labels of an event are drawn as unknown (grey).
 */
const CalendarLabelsContext = createContext<CalendarTag[]>([])

export function CalendarLabelsProvider({
  labels,
  children,
}: {
  labels: CalendarTag[]
  children: ReactNode
}) {
  return (
    <CalendarLabelsContext.Provider value={labels}>
      {children}
    </CalendarLabelsContext.Provider>
  )
}

export function useCalendarPreferenceLabels(): CalendarTag[] {
  return useContext(CalendarLabelsContext)
}
