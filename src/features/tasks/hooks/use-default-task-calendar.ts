'use client'

import type { Calendar } from '@/features/calendars/calendars-types'
import { useCalendarVisibility } from '@/features/calendars/hooks/useCalendarVisibility'
import { isSharedWithMe } from '@/features/calendars/utils/calendar-source-type'
import { useIsOtherOwner } from '@/hooks/use-is-other-owner'
import { useMemo } from 'react'
import { pickTaskCalendar } from '../utils/task-calendar'

/** Calendar of a new task: a checked one, so the task stays in the list. */
export function useDefaultTaskCalendar(
  writableCalendars: Calendar[]
): Calendar | null {
  const { isCalendarVisible } = useCalendarVisibility()
  const isOtherOwner = useIsOtherOwner()

  return useMemo(
    () =>
      pickTaskCalendar(writableCalendars, isCalendarVisible, (calendar) =>
        isSharedWithMe(calendar, isOtherOwner)
      ),
    [isCalendarVisible, isOtherOwner, writableCalendars]
  )
}
