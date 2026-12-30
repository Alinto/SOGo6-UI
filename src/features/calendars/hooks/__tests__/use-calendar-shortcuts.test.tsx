import { fireEvent, render, screen } from '@testing-library/react'
import { useCalendarShortcuts } from '../use-calendar-shortcuts'

const handlers = {
  onCreate: jest.fn(),
  onToday: jest.fn(),
  onPrevious: jest.fn(),
  onNext: jest.fn(),
  onViewChange: jest.fn(),
}

function Harness({ enabled = true }: { enabled?: boolean }) {
  useCalendarShortcuts(handlers, enabled)
  return <input aria-label="field" />
}

describe('useCalendarShortcuts', () => {
  beforeEach(() => jest.clearAllMocks())

  it('creates, moves and changes the view', () => {
    render(<Harness />)
    fireEvent.keyDown(document.body, { key: 'n' })
    fireEvent.keyDown(document.body, { key: 'j' })
    fireEvent.keyDown(document.body, { key: 'm' })
    expect(handlers.onCreate).toHaveBeenCalledTimes(1)
    expect(handlers.onNext).toHaveBeenCalledTimes(1)
    expect(handlers.onViewChange).toHaveBeenCalledWith('month')
  })

  it('leaves typing, browser shortcuts and open dialogs alone', () => {
    render(<Harness />)
    fireEvent.keyDown(screen.getByLabelText('field'), { key: 'n' })
    fireEvent.keyDown(document.body, { key: 'n', ctrlKey: true })
    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    document.body.append(dialog)
    fireEvent.keyDown(document.body, { key: 'n' })
    dialog.remove()
    expect(handlers.onCreate).not.toHaveBeenCalled()
  })

  it('does nothing when turned off', () => {
    render(<Harness enabled={false} />)
    fireEvent.keyDown(document.body, { key: 'n' })
    expect(handlers.onCreate).not.toHaveBeenCalled()
  })
})
