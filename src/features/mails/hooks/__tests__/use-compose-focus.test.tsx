import { act, render, screen } from '@testing-library/react'
import { markDraftRestored, useComposeFocus } from '../use-compose-focus'

type WindowProps = {
  draftId?: string
  hasRecipient?: boolean
  hasSubject?: boolean
  isMinimized?: boolean
  isModal?: boolean
}

function ComposeWindow({
  draftId = 'draft',
  hasRecipient = false,
  hasSubject = false,
  isMinimized = false,
  isModal = false,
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
          <textarea aria-label="Body" />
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

  it('goes to the first field left to fill in', () => {
    const { unmount } = render(<Page isOpen hasRecipient />)
    settle()
    expect(screen.getByLabelText('Subject')).toHaveFocus()
    unmount()

    render(<Page isOpen hasRecipient hasSubject />)
    settle()
    expect(screen.getByLabelText('Body')).toHaveFocus()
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
