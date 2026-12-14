import type { Task } from '../../tasks-types'
import {
  buildParentRelation,
  getParentUid,
  getSubtaskProgressMap,
  getSubtasks,
  getTaskUid,
  hideNestedSubtasks,
} from '../task-relations'

const parent: Task = { id: 'p', key: 'p', uid: 'uid-p', title: 'Parent' }
const child1: Task = {
  id: 'c1',
  key: 'c1',
  title: 'Child 1',
  status: 'completed',
  related_to: buildParentRelation('uid-p'),
}
const child2: Task = {
  id: 'c2',
  key: 'c2',
  title: 'Child 2',
  related_to: [{ uid: 'uid-p' }],
}
const orphan: Task = {
  id: 'o',
  key: 'o',
  title: 'Orphan',
  related_to: buildParentRelation('missing'),
}

describe('task relations', () => {
  it('uses the iCal uid, then the key', () => {
    expect(getTaskUid(parent)).toBe('uid-p')
    expect(getTaskUid(child1)).toBe('c1')
  })

  it('reads the parent uid, typed or not', () => {
    expect(getParentUid(child1)).toBe('uid-p')
    expect(getParentUid(child2)).toBe('uid-p')
    expect(getParentUid(parent)).toBeNull()
    expect(
      getParentUid({ ...parent, related_to: [{ uid: 'x', relation_type: 'sibling' }] })
    ).toBeNull()
  })

  it('finds subtasks and counts their progress', () => {
    const all = [parent, child1, child2, orphan]
    expect(getSubtasks(all, parent).map((t) => t.key)).toEqual(['c1', 'c2'])
    expect(getSubtaskProgressMap(all).get('uid-p')).toEqual({ done: 1, total: 2 })
  })

  it('hides subtasks only when their parent is in the list', () => {
    expect(
      hideNestedSubtasks([parent, child1, child2, orphan]).map((t) => t.key)
    ).toEqual(['p', 'o'])
    expect(hideNestedSubtasks([child1]).map((t) => t.key)).toEqual(['c1'])
  })
})
