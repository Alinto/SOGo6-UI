import { act, render, screen } from '@testing-library/react'
import { useTaskPanelFocus } from '../use-task-panel-focus'

function Page({
  taskKey,
  rows = ['a', 'b'],
  isBeside = true,
}: {
  taskKey: string | null
  rows?: string[]
  isBeside?: boolean
}) {
  const ref = useTaskPanelFocus(taskKey, isBeside)
  return (
    <>
      {rows.map((row) => (
        <button key={row} data-task-open="">
          {row}
        </button>
      ))}
      {taskKey && (
        <div ref={ref}>
          <aside tabIndex={-1} aria-label="Details">
            <button>Close</button>
          </aside>
        </div>
      )}
    </>
  )
}

const settle = () => act(() => jest.advanceTimersByTime(200))

describe('useTaskPanelFocus', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  it('goes to the panel, then back to the task', () => {
    const { rerender } = render(<Page taskKey={null} />)
    screen.getByText('b').focus()
    rerender(<Page taskKey="b" />)
    expect(screen.getByRole('complementary')).toHaveFocus()
    screen.getByText('Close').focus()
    rerender(<Page taskKey={null} />)
    settle()
    expect(screen.getByText('b')).toHaveFocus()
  })

  it('goes to another task when the open one was deleted', () => {
    const { rerender } = render(<Page taskKey={null} />)
    screen.getByText('b').focus()
    rerender(<Page taskKey="b" />)
    rerender(<Page taskKey={null} rows={['a']} />)
    settle()
    expect(screen.getByText('a')).toHaveFocus()
  })

  it('leaves the focus to the sheet of the narrow layout', () => {
    const { rerender } = render(<Page taskKey={null} isBeside={false} />)
    screen.getByText('b').focus()
    rerender(<Page taskKey="b" isBeside={false} />)
    settle()
    expect(screen.getByText('b')).toHaveFocus()
  })
})
