import { renderHook } from '@testing-library/react'
import { useDndAccessibility } from '../use-dnd-accessibility'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: object) =>
    `${key} ${JSON.stringify(values ?? {})}`,
}))

const names: Record<string, string> = { a: 'Spam', b: 'Work' }
const getName = (id: string | number) => names[id]
const event = (active: string, over: string | null) =>
  ({ active: { id: active }, over: over ? { id: over } : null }) as never

describe('useDndAccessibility', () => {
  it('reads names and positions, never ids', () => {
    const { result } = renderHook(() =>
      useDndAccessibility({ getName, items: ['a', 'b'] })
    )
    const { announcements } = result.current!
    expect(announcements?.onDragOver(event('a', 'b'))).toBe(
      'drag.position.string {"name":"Spam","position":2,"total":2}'
    )
    expect(announcements?.onDragEnd(event('a', null))).toBe(
      'drag.cancelled.string {"name":"Spam"}'
    )
  })

  it('reads the name of the place to drop on', () => {
    const { result } = renderHook(() =>
      useDndAccessibility({ getName, getTargetName: () => 'Completed' })
    )
    expect(result.current!.announcements?.onDragEnd(event('a', 'x'))).toBe(
      'drag.dropped.string {"name":"Spam","target":"Completed"}'
    )
  })
})
