import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

import TaskLabelsInput from '../task-labels-input'

describe('TaskLabelsInput', () => {
  it('adds a label on Enter, without duplicates', async () => {
    const onChange = jest.fn()
    render(<TaskLabelsInput value={['Work']} onChange={onChange} />)
    const field = screen.getByTestId('task-labels-input-field')
    await userEvent.type(field, 'Home{Enter}')
    expect(onChange).toHaveBeenCalledWith(['Work', 'Home'])
    onChange.mockClear()
    await userEvent.type(field, 'Work{Enter}')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('removes a label from its button, or with Backspace', async () => {
    const onChange = jest.fn()
    render(<TaskLabelsInput value={['Work', 'Home']} onChange={onChange} />)
    await userEvent.click(screen.getAllByRole('button', { name: 'labels.remove.string' })[0])
    expect(onChange).toHaveBeenCalledWith(['Home'])
    await userEvent.type(screen.getByTestId('task-labels-input-field'), '{Backspace}')
    expect(onChange).toHaveBeenLastCalledWith(['Work'])
  })

  it('suggests labels used elsewhere', async () => {
    const onChange = jest.fn()
    render(
      <TaskLabelsInput value={[]} onChange={onChange} suggestions={['Errands', 'Work']} />
    )
    await userEvent.type(screen.getByTestId('task-labels-input-field'), 'er')
    await userEvent.click(screen.getByRole('button', { name: 'Errands' }))
    expect(onChange).toHaveBeenCalledWith(['Errands'])
  })
})
