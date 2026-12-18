import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

import EventLabelPicker from '../event-label-picker'

const LABELS = [
  { name: 'CAL_MEETING', color: '#7367f0', is_default: true },
  { name: 'Perso', color: '#22c55e', is_default: false },
]

async function openList() {
  await userEvent.click(
    screen.getByRole('button', { name: 'eventForm.labels.choose.string' })
  )
}

describe('EventLabelPicker', () => {
  it('lists the user labels, built-in ones translated', async () => {
    render(<EventLabelPicker value={[]} onChange={jest.fn()} labels={LABELS} />)
    await openList()
    expect(
      screen.getByRole('checkbox', { name: 'labels.CAL_MEETING' })
    ).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Perso' })).toBeInTheDocument()
  })

  it('adds a built-in label by its untranslated key', async () => {
    const onChange = jest.fn()
    render(
      <EventLabelPicker value={['Perso']} onChange={onChange} labels={LABELS} />
    )
    await openList()
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'labels.CAL_MEETING' })
    )
    expect(onChange).toHaveBeenCalledWith(['Perso', 'CAL_MEETING'])
  })

  it('checks a label the event has, even written with another case', async () => {
    const onChange = jest.fn()
    render(
      <EventLabelPicker value={['perso']} onChange={onChange} labels={LABELS} />
    )
    await openList()
    const checkbox = screen.getByRole('checkbox', { name: 'Perso' })
    expect(checkbox).toBeChecked()
    await userEvent.click(checkbox)
    expect(onChange).toHaveBeenCalledWith([])
  })

  it('keeps an unknown value and lets it be removed', async () => {
    const onChange = jest.fn()
    render(
      <EventLabelPicker
        value={['Affaire', 'CAL_MEETING']}
        onChange={onChange}
        labels={LABELS}
      />
    )
    expect(screen.getByText('Affaire')).toBeInTheDocument()
    await userEvent.click(
      screen.getAllByRole('button', {
        name: 'eventForm.labels.remove.string',
      })[0]
    )
    expect(onChange).toHaveBeenCalledWith(['CAL_MEETING'])
  })

  it('says when the user has no label', async () => {
    render(<EventLabelPicker value={[]} onChange={jest.fn()} labels={[]} />)
    await openList()
    expect(
      screen.getByText('eventForm.labels.empty.string')
    ).toBeInTheDocument()
  })
})
