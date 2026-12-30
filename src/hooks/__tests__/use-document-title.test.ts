import { renderHook, waitFor } from '@testing-library/react'
import { useDocumentTitle } from '../use-document-title'

describe('useDocumentTitle', () => {
  afterEach(() => {
    document.title = ''
  })

  it('keeps the message subject over the folder name, then restores the folder', () => {
    document.title = 'Mail · SOGo'

    const folder = renderHook(() => useDocumentTitle('Inbox'))
    expect(document.title).toBe('Inbox · SOGo')

    const message = renderHook(() => useDocumentTitle('Hello', 1))
    expect(document.title).toBe('Hello · SOGo')

    message.unmount()
    expect(document.title).toBe('Inbox · SOGo')

    folder.unmount()
    expect(document.title).toBe('Mail · SOGo')
  })

  it('updates the winning title when the subject changes', () => {
    document.title = 'Mail · SOGo'
    const folder = renderHook(() => useDocumentTitle('Inbox'))
    const message = renderHook(
      ({ subject }: { subject: string }) => useDocumentTitle(subject, 1),
      { initialProps: { subject: 'Hello' } }
    )

    message.rerender({ subject: 'Updated' })
    expect(document.title).toBe('Updated · SOGo')

    message.unmount()
    folder.unmount()
  })

  it('stays when Next writes the title of the page afterwards', async () => {
    document.title = 'SOGo'
    const folder = renderHook(() => useDocumentTitle('Inbox'))

    document.title = 'Mail · SOGo'
    await waitFor(() => expect(document.title).toBe('Inbox · SOGo'))

    folder.unmount()
    expect(document.title).toBe('Mail · SOGo')
  })

  it('does not write the title forever when it has extra spaces', async () => {
    document.title = 'SOGo'
    const setTitle = jest.spyOn(document, 'title', 'set')
    // Without the fix, the endless writes would block the test: stop them.
    setTitle.mockImplementation((value) => {
      if (setTitle.mock.calls.length > 20) return
      const element = document.querySelector('title')
      if (element) element.textContent = value
    })
    const message = renderHook(() => useDocumentTitle(' Hello \t  world  ', 1))
    await new Promise((resolve) => setTimeout(resolve, 20))

    expect(document.title).toBe('Hello world · SOGo')
    expect(setTitle).toHaveBeenCalledTimes(1)

    setTitle.mockRestore()
    message.unmount()
  })
})
