import type { Task } from '../../tasks-types'
import {
  isMixedStatusView,
  isRecentlyCompleted,
  taskMatchesListFilter,
} from '../task-list-filter'

const base: Task = {
  id: '1',
  title: 'Test',
  status: 'needs_action',
}

describe('taskMatchesListFilter', () => {
  it('matches today when due is today', () => {
    const today = new Date()
    today.setHours(15, 0, 0, 0)
    expect(
      taskMatchesListFilter({ ...base, due: today.toISOString() }, 'today')
    ).toBe(true)
  })

  it('matches completed view', () => {
    expect(
      taskMatchesListFilter({ ...base, status: 'completed' }, 'completed')
    ).toBe(true)
    expect(taskMatchesListFilter(base, 'completed')).toBe(false)
  })

  it('matches the in progress and cancelled views on status only', () => {
    expect(
      taskMatchesListFilter({ ...base, status: 'in_process' }, 'in_process')
    ).toBe(true)
    expect(taskMatchesListFilter(base, 'in_process')).toBe(false)
    expect(
      taskMatchesListFilter({ ...base, status: 'cancelled' }, 'cancelled')
    ).toBe(true)
    expect(
      taskMatchesListFilter({ ...base, status: 'completed' }, 'cancelled')
    ).toBe(false)
  })

  it('keeps cancelled tasks out of the open-task views', () => {
    expect(taskMatchesListFilter({ ...base, status: 'cancelled' }, 'all')).toBe(
      false
    )
  })
})

describe('isMixedStatusView', () => {
  it('is true only for the views mixing several statuses', () => {
    expect(isMixedStatusView('all')).toBe(true)
    expect(isMixedStatusView('today')).toBe(true)
    expect(isMixedStatusView('upcoming')).toBe(true)
    expect(isMixedStatusView('overdue')).toBe(false)
    expect(isMixedStatusView('in_process')).toBe(false)
    expect(isMixedStatusView('completed')).toBe(false)
    expect(isMixedStatusView('cancelled')).toBe(false)
  })
})

describe('isRecentlyCompleted', () => {
  const now = new Date('2026-12-16T12:00:00.000Z')

  it('keeps tasks completed in the last 7 days', () => {
    expect(
      isRecentlyCompleted(
        { ...base, completed_at: '2026-12-12T12:00:00.000Z' },
        now
      )
    ).toBe(true)
    expect(
      isRecentlyCompleted(
        { ...base, completed_at: '2026-12-01T12:00:00.000Z' },
        now
      )
    ).toBe(false)
  })

  it('falls back on the last update, then keeps undated tasks', () => {
    expect(
      isRecentlyCompleted(
        { ...base, updated_at: '2026-11-01T12:00:00.000Z' },
        now
      )
    ).toBe(false)
    expect(isRecentlyCompleted(base, now)).toBe(true)
  })
})
