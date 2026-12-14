import type { TaskRelation } from '../../tasks-types'
import { serializeTaskBody } from '../serialize-task'

describe('serializeTaskBody', () => {
  it('maps due to date_due and omits due', () => {
    const body = serializeTaskBody({
      title: 'Task',
      due: '2026-04-22T17:00:00.000Z',
    })

    expect(body).toEqual({
      title: 'Task',
      date_due: '2026-04-22T17:00:00.000Z',
    })
    expect(body).not.toHaveProperty('due')
  })

  it('serializes legacy related_to string uids as objects', () => {
    const body = serializeTaskBody({
      title: 'Task',
      // Older callers sent bare uids; the serializer still accepts them.
      related_to: ['uid-1', 'uid-2'] as unknown as TaskRelation[],
    })

    expect(body.related_to).toEqual([{ uid: 'uid-1' }, { uid: 'uid-2' }])
  })

  it('keeps the relation type of a subtask parent link', () => {
    const body = serializeTaskBody({
      title: 'Subtask',
      related_to: [{ uid: 'parent-uid', relation_type: 'parent' }],
    })

    expect(body.related_to).toEqual([
      { uid: 'parent-uid', relation_type: 'parent' },
    ])
  })

  it('only includes defined patch fields', () => {
    const body = serializeTaskBody({
      status: 'completed',
      percent_complete: 100,
    })

    expect(body).toEqual({
      status: 'completed',
      percent_complete: 100,
    })
    expect(body).not.toHaveProperty('title')
    expect(body).not.toHaveProperty('due')
    expect(body).not.toHaveProperty('date_due')
  })
})
