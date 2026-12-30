import { act, fireEvent, render, screen } from '@testing-library/react'
import { markDraftRestored, useComposeFocus } from '../use-compose-focus'

type WindowProps = {
  draftId?: string
  hasRecipient?: boolean
  hasSubject?: boolean
  isMinimized?: boolean
  isModal?: boolean
  isLoading?: boolean
}

function ComposeWindow({
  draftId = 'draft',
  hasRecipient = false,
  hasSubject = false,
  isMinimized = false,
  isModal = false,
  isLoading = false,
}: WindowProps) {
  const ref = useComposeFocus({
    draftId,
    hasRecipient,
    hasSubject,
    isMinimized,
    isModal,
  })
  return (
    <div ref={ref}>
      <h2 tabIndex={-1}>Title</h2>
      {isMinimized ? (
        <button data-compose-restore>Restore</button>
      ) : (
        <>
          <input data-field="to" aria-label="To" />
          <input name="subject" aria-label="Subject" />
          {!isLoading && <textarea aria-label="Body" />}
        </>
      )}
    </div>
  )
}

function Page({ isOpen, ...props }: WindowProps & { isOpen: boolean }) {
  return (
    <>
      <div data-app-shell="">
        <button>Reply</button>
      </div>
      {isOpen && <ComposeWindow {...props} />}
    </>
  )
}

const settle = () => act(() => jest.advanceTimersByTime(200))

describe('useComposeFocus', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  it('goes to the recipients, then back to what opened the window', () => {
    const { rerender } = render(<Page isOpen={false} />)
    screen.getByText('Reply').focus()
    rerender(<Page isOpen />)
    settle()
    expect(screen.getByLabelText('To')).toHaveFocus()

    rerender(<Page isOpen={false} />)
    settle()
    expect(screen.getByText('Reply')).toHaveFocus()
  })

  it('stays on the title on a touch screen, whose keyboard would open', () => {
    const { rerender } = render(<Page isOpen={false} />)
    const touch = new MouseEvent('pointerdown', { bubbles: true })
    Object.defineProperty(touch, 'pointerType', { value: 'touch' })
    document.body.dispatchEvent(touch)
    rerender(<Page isOpen />)
    settle()
    expect(screen.getByText('Title')).toHaveFocus()
    fireEvent.keyDown(document.body, { key: 'Shift' })
  })

  it('goes to the first field left to fill in', () => {
    const { unmount } = render(<Page isOpen hasRecipient />)
    settle()
    expect(screen.getByLabelText('Subject')).toHaveFocus()
    unmount()

    render(<Page isOpen hasRecipient hasSubject />)
    settle()
    expect(screen.getByLabelText('Body')).toHaveFocus()
  })

  it('goes to the text once the editor is loaded, unless the user moved on', async () => {
    // The page draws the editor itself, later.
    const addEditor = (root: HTMLElement) => {
      const editor = document.createElement('textarea')
      editor.setAttribute('aria-label', 'Late body')
      root.append(editor)
      return editor
    }
    const open = () => {
      const view = render(<Page isOpen hasRecipient hasSubject isLoading />)
      settle()
      return view
    }

    const { unmount } = open()
    const title = screen.getByText('Title')
    expect(title).toHaveFocus()
    const editor = addEditor(title.parentElement!)
    await act(async () => {})
    expect(editor).toHaveFocus()
    unmount()

    open()
    screen.getByLabelText('Subject').focus()
    addEditor(screen.getByText('Title').parentElement!)
    await act(async () => {})
    expect(screen.getByLabelText('Subject')).toHaveFocus()
  })

  it('leaves the focus alone for a draft the app reopens', () => {
    markDraftRestored('restored')
    render(<Page isOpen draftId="restored" />)
    settle()
    expect(document.body).toHaveFocus()
  })

  it('follows the window when it is minimized and restored', () => {
    const { rerender } = render(<Page isOpen />)
    settle()
    rerender(<Page isOpen isMinimized />)
    expect(screen.getByText('Restore')).toHaveFocus()
    rerender(<Page isOpen />)
    expect(screen.getByLabelText('To')).toHaveFocus()
  })

  it('takes the page behind out of reach only while it covers it', () => {
    const { container, rerender } = render(<Page isOpen isModal />)
    const shell = container.querySelector('[data-app-shell]')
    expect(shell).toHaveAttribute('inert')
    rerender(<Page isOpen={false} />)
    expect(shell).not.toHaveAttribute('inert')
  })
})
