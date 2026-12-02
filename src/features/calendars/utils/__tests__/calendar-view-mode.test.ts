import { Views } from 'react-big-calendar'
import {
  DAY_BY_CALENDAR_VIEW,
  isSingleDayView,
  toBigCalendarView,
} from '../calendar-view-mode'

describe('calendar view mode', () => {
  it('renders the day-by-calendar view with the react-big-calendar day view', () => {
    expect(toBigCalendarView(DAY_BY_CALENDAR_VIEW)).toBe(Views.DAY)
  })

  it('keeps react-big-calendar views unchanged', () => {
    expect(toBigCalendarView(Views.WEEK)).toBe(Views.WEEK)
    expect(toBigCalendarView(Views.AGENDA)).toBe(Views.AGENDA)
  })

  it('treats day and day-by-calendar as single-day views', () => {
    expect(isSingleDayView(Views.DAY)).toBe(true)
    expect(isSingleDayView(DAY_BY_CALENDAR_VIEW)).toBe(true)
    expect(isSingleDayView(Views.WEEK)).toBe(false)
    expect(isSingleDayView(Views.MONTH)).toBe(false)
  })
})
