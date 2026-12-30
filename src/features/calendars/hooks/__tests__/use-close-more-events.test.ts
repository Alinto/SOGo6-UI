import { fireEvent, renderHook } from '@testing-library/react'
import { useCloseMoreEventsOnEscape } from '../use-close-more-events'

describe('useCloseMoreEventsOnEscape', () => {
  const onPress = jest.fn()

  beforeEach(() => {
    onPress.mockClear()
    document.addEventListener('mousedown', onPress)
  })
  afterEach(() => {
    document.removeEventListener('mousedown', onPress)
    document.body.innerHTML = ''
  })

  it('reports a press outside when the list is open', () => {
    renderHook(() => useCloseMoreEventsOnEscape())
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onPress).not.toHaveBeenCalled()

    document.body.innerHTML = '<div class="rbc-overlay"></div>'
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('lets an open card close first', () => {
    renderHook(() => useCloseMoreEventsOnEscape())
    document.body.innerHTML =
      '<div class="rbc-overlay"></div><div role="dialog"></div>'
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onPress).not.toHaveBeenCalled()
  })

  it('ignores the compose window, which leaves the page usable', () => {
    renderHook(() => useCloseMoreEventsOnEscape())
    document.body.innerHTML =
      '<div class="rbc-overlay"></div><div role="dialog" aria-modal="false"></div>'
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onPress).toHaveBeenCalledTimes(1)
  })
})
