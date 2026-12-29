'use client'

import {
  DEFAULT_WORKING_HOURS,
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

export function useWorkingHours(): WorkingHours {
  const { preferences } = useProfile()
  const general = preferences?.USER_CALENDAR_GENERAL
  const start = general?.SOGO_U_WORKDAY_START_TIME
  const end = general?.SOGO_U_WORKDAY_END_TIME
  return useMemo(() => toWorkingHours(start, end), [start, end])
}
