import { render, screen } from '@testing-library/react'
import MailSubject from '../mail-subject'

describe('MailSubject', () => {
  it('takes the focus when the opened row took it away', () => {
    render(<MailSubject subject="Hello" />)
    expect(screen.getByRole('heading', { name: 'Hello' })).toHaveFocus()
  })

  it('leaves the focus on an element that still has it', () => {
    render(<input aria-label="search" />)
    screen.getByRole('textbox').focus()
    render(<MailSubject subject="Hello" />)
    expect(screen.getByRole('textbox')).toHaveFocus()
  })
})
