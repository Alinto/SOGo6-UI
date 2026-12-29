import type { Calendar } from '@/features/calendars/calendars-types'
import { canAddTaskTo, getTaskPermissions } from '../task-permissions'

const shared = (
  level: 'view-all' | 'modify',
  erase: boolean,
  privateLevel: 'view-all' | 'modify' = level
) =>
  ({
    key: 'shared',
    id: 'shared',
    name: 'Shared',
    source_type: 'shared',
    rights: {
      public: level,
      confidential: level,
      private: privateLevel,
      can_create_objects: level === 'modify',
      can_erase_objects: erase,
    },
  }) as unknown as Calendar

describe('getTaskPermissions', () => {
  it('grants everything in a personal calendar', () => {
    const personal = { key: 'mine', source_type: 'personal' } as Calendar
    expect(getTaskPermissions({}, personal)).toEqual({
      canModify: true,
      canDelete: true,
    })
  })

  it('grants everything while the calendar is unknown: the server decides', () => {
    expect(getTaskPermissions({}, undefined)).toEqual({
      canModify: true,
      canDelete: true,
    })
  })

  it('follows the rights of a shared calendar', () => {
    expect(getTaskPermissions({}, shared('view-all', false))).toEqual({
      canModify: false,
      canDelete: false,
    })
    expect(getTaskPermissions({}, shared('modify', false))).toEqual({
      canModify: true,
      canDelete: false,
    })
    expect(getTaskPermissions({}, shared('modify', true))).toEqual({
      canModify: true,
      canDelete: true,
    })
  })

  it('uses the level of the task classification', () => {
    const calendar = shared('modify', true, 'view-all')
    expect(
      getTaskPermissions({ visibility: 'public' }, calendar).canModify
    ).toBe(true)
    expect(
      getTaskPermissions({ visibility: 'private' }, calendar).canModify
    ).toBe(false)
  })

  it('never modifies a subscription', () => {
    const subscription = {
      key: 'sub',
      source_type: 'subscription',
    } as Calendar
    expect(getTaskPermissions({}, subscription)).toEqual({
      canModify: false,
      canDelete: false,
    })
  })
})

describe('canAddTaskTo', () => {
  it('follows the right to create in the calendar', () => {
    expect(canAddTaskTo(shared('modify', false))).toBe(true)
    expect(canAddTaskTo(shared('view-all', false))).toBe(false)
    expect(canAddTaskTo(undefined)).toBe(true)
  })
})
