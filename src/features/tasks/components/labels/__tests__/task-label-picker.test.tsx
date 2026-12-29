import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

let mockLabels: { name: string; color: string | null; is_default: boolean }[] =
  []

jest.mock('@/features/calendars/hooks/use-calendar-label-options', () => ({
  useCalendarLabelOptions: () => ({ labels: mockLabels, isLoaded: true }),
}))

import TaskLabelPicker from '../task-label-picker'

describe('TaskLabelPicker', () => {
  beforeEach(() => {
    mockLabels = [
      { name: 'CAL_MEETING', color: '#7367f0', is_default: true },
      { name: 'Perso', color: '#22c55e', is_default: false },
    ]
  })

  it('offers the calendar labels and stores a built-in one by its key', async () => {
    const onChange = jest.fn()
    render(<TaskLabelPicker value={['Perso']} onChange={onChange} />)
    await userEvent.click(
      screen.getByRole('button', { name: 'labels.choose.string' })
    )
    expect(screen.getByRole('checkbox', { name: 'Perso' })).toBeChecked()
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'labels.CAL_MEETING' })
    )
    expect(onChange).toHaveBeenCalledWith(['Perso', 'CAL_MEETING'])
  })

  it('shows an unknown label in grey and lets it be removed', async () => {
    const onChange = jest.fn()
    render(<TaskLabelPicker value={['Old', 'Perso']} onChange={onChange} />)
    expect(screen.getByTitle('labels.unknown.string')).toHaveTextContent('Old')
    await userEvent.click(
      screen.getAllByRole('button', { name: 'labels.remove.string' })[0]
    )
    expect(onChange).toHaveBeenCalledWith(['Perso'])
  })

  it('tells where to create labels when the user has none', async () => {
    mockLabels = []
    render(<TaskLabelPicker value={[]} onChange={jest.fn()} />)
    await userEvent.click(
      screen.getByRole('button', { name: 'labels.choose.string' })
    )
    expect(screen.getByText('labels.empty.string')).toBeInTheDocument()
  })
})
