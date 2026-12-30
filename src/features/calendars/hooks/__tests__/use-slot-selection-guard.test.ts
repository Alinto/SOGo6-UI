import { fireEvent, renderHook } from '@testing-library/react'
import { useSlotSelectionGuard } from '../use-slot-selection-guard'

describe('useSlotSelectionGuard', () => {
  it('accepts a pointer press and refuses the click replayed by a key', () => {
    const { result } = renderHook(() => useSlotSelectionGuard())
    fireEvent.mouseDown(document.body)
    expect(result.current()).toBe(true)
    fireEvent.keyDown(document.body, { key: 'a' })
    expect(result.current()).toBe(false)
  })
})
