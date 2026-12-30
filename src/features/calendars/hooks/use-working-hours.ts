'use client'

import {
  DEFAULT_WORKING_HOURS,
  type DaySpan,
  type WorkingHours,
} from '@/features/calendars/components/utils'
import { useProfile } from '@/features/user-profile'
import { useMemo } from 'react'

function parseHour(value: string | undefined): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(value ?? '')
  if (!match) return null
  return Number(match[1]) + Number(match[2]) / 60
}

/** Hours of the working day from the user's preferences (`HH:mm`). */
export function toWorkingHours(
  startTime: string | undefined,
  endTime: string | undefined
): WorkingHours {
  const start = parseHour(startTime)
  const end = parseHour(endTime)
  if (start === null || end === null || end <= start) {
    return DEFAULT_WORKING_HOURS
  }
  // The grid works in whole hours and `end` is the last hour included.
  return { start: Math.floor(start), end: Math.min(23, Math.ceil(end) - 1) }
}

/** The working day in minutes since midnight, to the minute. */
export function toWorkdaySpan(
  startTime: string | undefined,
  endTime: string | undefined
): DaySpan {
  const start = parseHour(startTime)
  const end = parseHour(endTime)
  if (start === null || end === null || end <= start) {
    return {
      from: DEFAULT_WORKING_HOURS.start * 60,
      to: (DEFAULT_WORKING_HOURS.end + 1) * 60,
    }
  }
  return { from: Math.round(start * 60), to: Math.round(end * 60) }
}

function useWorkdayPreferences() {
  const { preferences } = useProfile()
  const general = preferences?.USER_CALENDAR_GENERAL
  return {
    start: general?.SOGO_U_WORKDAY_START_TIME,
    end: general?.SOGO_U_WORKDAY_END_TIME,
  }
}

export function useWorkingHours(): WorkingHours {
  const { start, end } = useWorkdayPreferences()
  return useMemo(() => toWorkingHours(start, end), [start, end])
}

export function useWorkdaySpan(): DaySpan {
  const { start, end } = useWorkdayPreferences()
  return useMemo(() => toWorkdaySpan(start, end), [start, end])
}
