import '@testing-library/jest-dom'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const mockUpdateVCard = jest.fn()

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('../../../store/address-books-api', () => ({
  useUpdateVCardMutation: () => [mockUpdateVCard, { isLoading: false }],
}))

import { NoteField } from '../note-field'

describe('NoteField', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUpdateVCard.mockReturnValue({
      unwrap: () => Promise.resolve({ note: 'Updated note' }),
    })
  })

  it('shows an empty inline editor with a placeholder', () => {
    render(<NoteField contactId="c1" bookId="work" />)
    const textbox = screen.getByRole('textbox', { name: 'notes.string' })
    expect(textbox).toHaveValue('')
    expect(textbox).toHaveAttribute('placeholder', 'note_placeholder.string')
  })

  it('saves the note when the field loses focus', async () => {
    render(<NoteField contactId="c1" bookId="work" note="Hello" />)
    const textbox = screen.getByRole('textbox', { name: 'notes.string' })

    fireEvent.change(textbox, { target: { value: '  Updated note ' } })
    fireEvent.blur(textbox)

    await waitFor(() => {
      expect(mockUpdateVCard).toHaveBeenCalledWith({
        id: 'c1',
        book_id: 'work',
        note: 'Updated note',
      })
    })
  })

  it('does not save an unchanged note', () => {
    render(<NoteField contactId="c1" bookId="work" note="Hello" />)
    fireEvent.blur(screen.getByRole('textbox', { name: 'notes.string' }))
    expect(mockUpdateVCard).not.toHaveBeenCalled()
  })

  it('puts back the saved note on Escape without saving', async () => {
    const user = userEvent.setup()
    render(<NoteField contactId="c1" bookId="work" note="Hello" />)
    const textbox = screen.getByRole('textbox', { name: 'notes.string' })

    await user.click(textbox)
    await user.type(textbox, ' world')
    await user.keyboard('{Escape}')

    expect(textbox).toHaveValue('Hello')
    expect(mockUpdateVCard).not.toHaveBeenCalled()
  })

  it('keeps the text and shows the error when saving fails', async () => {
    mockUpdateVCard.mockReturnValue({
      unwrap: () => Promise.reject({ status: 500 }),
    })
    render(<NoteField contactId="c1" bookId="work" note="Hello" />)
    const textbox = screen.getByRole('textbox', { name: 'notes.string' })

    fireEvent.change(textbox, { target: { value: 'Lost?' } })
    fireEvent.blur(textbox)

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(textbox).toHaveValue('Lost?')
    expect(textbox).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows the note of another contact when it changes', () => {
    const { rerender } = render(
      <NoteField contactId="c1" bookId="work" note="First" />
    )
    rerender(<NoteField contactId="c2" bookId="work" note="Second" />)
    expect(screen.getByRole('textbox', { name: 'notes.string' })).toHaveValue(
      'Second'
    )
  })

  describe('readOnly (no edit right)', () => {
    it('shows the note as text, without an editor', () => {
      render(<NoteField contactId="c1" bookId="work" note="Hello" readOnly />)
      expect(screen.getByText('Hello')).toBeInTheDocument()
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    })

    it('says there is no note when it is empty', () => {
      render(<NoteField contactId="c1" bookId="work" readOnly />)
      expect(screen.getByText('no_notes.string')).toBeInTheDocument()
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    })

    it('removes the editor when the edit right is revoked', () => {
      const { rerender } = render(<NoteField contactId="c1" bookId="work" />)
      expect(screen.getByRole('textbox')).toBeInTheDocument()
      rerender(<NoteField contactId="c1" bookId="work" readOnly />)
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    })
  })
})
