import type { Task } from '../../tasks-types'
import { getTaskDateGroup, groupTasks, sortTasks } from '../task-grouping'

const now = new Date(2026, 11, 14, 10, 0)
const at = (d: number, h = 9) => new Date(2026, 11, d, h).toISOString()
const task = (over: Partial<Task>): Task => ({
  id: over.key ?? 'k',
  key: 'k',
  title: 'T',
  status: 'needs_action',
  ...over,
})

describe('getTaskDateGroup', () => {
  it('buckets by due date', () => {
    expect(getTaskDateGroup(task({ due: at(10) }), now)).toBe('overdue')
    expect(getTaskDateGroup(task({ due: at(14, 20) }), now)).toBe('today')
    expect(getTaskDateGroup(task({ due: at(15) }), now)).toBe('tomorrow')
    expect(getTaskDateGroup(task({ due: at(19) }), now)).toBe('this_week')
    expect(getTaskDateGroup(task({ due: at(30) }), now)).toBe('later')
    expect(getTaskDateGroup(task({ due: null }), now)).toBe('no_date')
    expect(
      getTaskDateGroup(task({ due: at(10), status: 'completed' }), now)
    ).toBe('completed')
  })
})

describe('sortTasks', () => {
  const a = task({ key: 'a', title: 'B', due: at(20), priority: 9 })
  const b = task({ key: 'b', title: 'A', due: at(15), priority: 1 })
  const c = task({ key: 'c', title: 'C', due: null, priority: 0 })

  it('sorts by due date with undated tasks last', () => {
    expect(sortTasks([c, a, b], 'due').map((t) => t.key)).toEqual(['b', 'a', 'c'])
  })

  it('sorts by priority, none last', () => {
    expect(sortTasks([c, a, b], 'priority').map((t) => t.key)).toEqual([
      'b',
      'a',
      'c',
    ])
  })

  it('sorts by title', () => {
    expect(sortTasks([c, a, b], 'title').map((t) => t.key)).toEqual(['b', 'a', 'c'])
  })

  it('does not mutate its input', () => {
    const input = [c, a, b]
    sortTasks(input, 'due')
    expect(input.map((t) => t.key)).toEqual(['c', 'a', 'b'])
  })
})

describe('groupTasks', () => {
  const tasks = [
    task({ key: 'a', due: at(10), priority: 1, calendar_key: 'cal-1' }),
    task({ key: 'b', due: null, priority: 0, calendar_key: 'cal-2' }),
  ]

  it('keeps the date groups in a fixed order', () => {
    const groups = groupTasks(tasks, 'date', { now })
    expect(groups.map((g) => g.id)).toEqual(['overdue', 'no_date'])
  })

  it('groups by priority level', () => {
    expect(groupTasks(tasks, 'priority').map((g) => g.priority)).toEqual([
      'high',
      'none',
    ])
  })

  it('groups by calendar with its name and color', () => {
    const groups = groupTasks(tasks, 'calendar', {
      calendars: [{ key: 'cal-1', name: 'Work', color: '#f00' }],
    })
    expect(groups[0]).toEqual(
      expect.objectContaining({ label: 'Work', color: '#f00', kind: 'calendar' })
    )
    expect(groups[1].label).toBe('cal-2')
  })

  it('returns one group, or none, without grouping', () => {
    expect(groupTasks(tasks, 'none')).toHaveLength(1)
    expect(groupTasks([], 'none')).toHaveLength(0)
  })
})
