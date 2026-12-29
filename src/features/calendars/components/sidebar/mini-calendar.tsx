'use client'

import { Calendar } from '@/components/ui/calendar-lazy'
import { setShownDate } from '@/features/calendars/store/calendar-ui-slice'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { isSameMonth } from 'date-fns'
import { useLocale } from 'next-intl'
import { memo, useMemo, useState } from 'react'

/** Month in the sidebar: shows the day displayed, and goes to another one. */
function MiniCalendar() {
  const locale = useLocale()
  const dispatch = useAppDispatch()
  const shownDate = useAppSelector((state) => state.calendarUi.shownDate)
  const selected = useMemo(
    () => (shownDate === null ? new Date() : new Date(shownDate)),
    [shownDate]
  )
  const [month, setMonth] = useState(selected)
  const [followed, setFollowed] = useState(selected)

  // Follow the calendar when it moves; browsing here does not move it.
  if (followed !== selected) {
    setFollowed(selected)
    if (!isSameMonth(selected, month)) setMonth(selected)
  }

  return (
    <Calendar
      mode="single"
      required
      locale={getDateFnsLocale(locale)}
      selected={selected}
      month={month}
      onMonthChange={setMonth}
      onSelect={(day: Date | undefined) => {
        if (day) dispatch(setShownDate(day.getTime()))
      }}
      className="[&_button[data-selected-single=true]]:bg-sidebar-foreground [&_button[data-selected-single=true]]:text-sidebar [&_button:hover]:bg-sidebar-accent [&_button:hover]:text-sidebar-accent-foreground w-full bg-transparent p-1 text-inherit [--cell-size:--spacing(7)] [&_button]:text-xs"
      classNames={{
        root: 'w-full',
        week: 'mt-0.5 flex w-full',
        month: 'flex w-full flex-col gap-2',
        today: 'rounded-md ring-1 ring-current ring-inset',
        outside: 'opacity-60',
      }}
    />
  )
}

export default memo(MiniCalendar)
