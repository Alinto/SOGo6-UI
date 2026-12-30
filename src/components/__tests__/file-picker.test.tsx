import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import FilePicker from '../file-picker'

function Field() {
  const [file, setFile] = useState<File | null>(null)
  return (
    <FilePicker
      label="ICS file"
      chooseLabel="Choose a file"
      emptyLabel="No file chosen"
      file={file}
      onChange={setFile}
    />
  )
}

describe('FilePicker', () => {
  it('shows the name of the chosen file', async () => {
    render(<Field />)
    expect(screen.getByText('No file chosen')).toBeInTheDocument()

    await userEvent.upload(
      screen.getByLabelText('ICS file'),
      new File(['x'], 'events.ics')
    )
    expect(screen.getByText('events.ics')).toBeInTheDocument()
    expect(screen.getByLabelText('ICS file')).toHaveAccessibleDescription(
      'events.ics'
    )
  })
})
