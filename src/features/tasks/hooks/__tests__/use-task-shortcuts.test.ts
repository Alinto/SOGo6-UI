import { renderHook } from '@testing-library/react'
import { useTaskShortcuts } from '../use-task-shortcuts'

function press(key: string, target: EventTarget = window) {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
}

describe('useTaskShortcuts', () => {
  const handlers = () => ({
    onNew: jest.fn(),
    onSearch: jest.fn(),
    onToggleOpenTask: jest.fn(),
    onEscape: jest.fn(),
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('maps n, /, x and Escape', () => {
    const h = handlers()
    renderHook(() => useTaskShortcuts(h))
    press('n')
    press('/')
    press('x')
    press('Escape')
    expect(h.onNew).toHaveBeenCalledTimes(1)
    expect(h.onSearch).toHaveBeenCalledTimes(1)
    expect(h.onToggleOpenTask).toHaveBeenCalledTimes(1)
    expect(h.onEscape).toHaveBeenCalledTimes(1)
  })

  it('ignores keys typed in a field', () => {
    const h = handlers()
    renderHook(() => useTaskShortcuts(h))
    const input = document.createElement('input')
    document.body.appendChild(input)
    press('n', input)
    expect(h.onNew).not.toHaveBeenCalled()
  })

  it('leaves the keyboard to an open dialog', () => {
    const h = handlers()
    renderHook(() => useTaskShortcuts(h))
    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'alertdialog')
    document.body.appendChild(dialog)
    press('n')
    press('Escape')
    expect(h.onNew).not.toHaveBeenCalled()
    expect(h.onEscape).not.toHaveBeenCalled()
  })
})
