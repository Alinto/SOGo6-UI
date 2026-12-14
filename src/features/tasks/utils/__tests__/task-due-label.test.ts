import { enUS } from 'date-fns/locale'
import { formatTaskDue, getDueToneClassName } from '../task-due-label'

const now = new Date(2026, 11, 14, 10, 0) // Monday 14 Dec 2026
const relativeLabel = (key: string) => key.toUpperCase()
const fmt = (due: Date | string | null, isDone = false) =>
  formatTaskDue(typeof due === 'string' || due === null ? due : due.toISOString(), {
    locale: enUS,
    relativeLabel,
    now,
    isDone,
  })

describe('formatTaskDue', () => {
  it('returns null without a valid date', () => {
    expect(fmt(null)).toBeNull()
    expect(fmt('not a date')).toBeNull()
  })

  it('uses relative words around today', () => {
    expect(fmt(new Date(2026, 11, 14))?.label).toBe('TODAY')
    expect(fmt(new Date(2026, 11, 15))?.label).toBe('TOMORROW')
    expect(fmt(new Date(2026, 11, 13))?.label).toBe('YESTERDAY')
  })

  it('uses the weekday within a week, then the date', () => {
    expect(fmt(new Date(2026, 11, 18))?.label).toBe('Friday')
    expect(fmt(new Date(2026, 11, 30))?.label).toBe('30 Dec')
    expect(fmt(new Date(2027, 0, 4))?.label).toBe('4 Jan 2027')
  })

  it('shows the time only when it is not midnight', () => {
    expect(fmt(new Date(2026, 11, 14))?.time).toBeNull()
    expect(fmt(new Date(2026, 11, 14, 14, 30))?.time).toBe('2:30 PM')
  })

  it('picks a tone from the distance to today', () => {
    expect(fmt(new Date(2026, 11, 10))?.tone).toBe('overdue')
    expect(fmt(new Date(2026, 11, 14, 18))?.tone).toBe('today')
    expect(fmt(new Date(2026, 11, 17))?.tone).toBe('soon')
    expect(fmt(new Date(2027, 1, 1))?.tone).toBe('later')
    expect(fmt(new Date(2026, 11, 10), true)?.tone).toBe('done')
  })

  it('maps every tone to classes', () => {
    expect(getDueToneClassName('overdue')).toContain('destructive')
    expect(getDueToneClassName('today')).toContain('warning')
    expect(getDueToneClassName('later')).toContain('muted')
  })
})
