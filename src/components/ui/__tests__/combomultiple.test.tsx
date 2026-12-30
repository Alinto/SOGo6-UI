import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { MultiSelect } from '../combomultiple'

beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn()
})

const coloredOptions = [
  { value: 'Work', label: 'Travail', color: '#8b5cf6' },
  { value: 'toto', label: 'toto', color: 'hsl(var(--primary))' },
]

describe('MultiSelect', () => {
  it('joins the selected labels without colors', () => {
    render(
      <MultiSelect
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
        selected={['a', 'b']}
        onChange={jest.fn()}
      />
    )
    expect(screen.getByRole('combobox')).toHaveTextContent('A, B')
    expect(screen.queryByTestId('multi-select-color-dot')).toBeNull()
  })

  it('shows a colored dot before each selected label', () => {
    render(
      <MultiSelect
        options={coloredOptions}
        selected={['Work', 'toto']}
        onChange={jest.fn()}
      />
    )
    const trigger = screen.getByRole('combobox')
    expect(trigger).toHaveTextContent('Travail')
    expect(trigger).toHaveTextContent('toto')
    const dots = screen.getAllByTestId('multi-select-color-dot')
    expect(dots).toHaveLength(2)
    expect(dots[0]).toHaveStyle({ backgroundColor: '#8b5cf6' })
  })

  it('shows every selected label as a chip in its color', () => {
    render(
      <MultiSelect
        options={coloredOptions}
        selected={['Work', 'toto']}
        onChange={jest.fn()}
      />
    )
    const chips = screen.getAllByTestId('multi-select-chip')
    expect(chips.map((chip) => chip.textContent)).toEqual(['Travail', 'toto'])
    expect(chips[0]).toHaveStyle({ borderColor: '#8b5cf6' })
    // The whole name on hover, as a long one is cut inside its chip.
    expect(chips[0]).toHaveAttribute('title', 'Travail')
  })

  it('shows a selected value missing from the options as is', () => {
    render(
      <MultiSelect
        options={coloredOptions}
        selected={['Work', 'deleted']}
        onChange={jest.fn()}
        placeholder="Pick"
      />
    )
    expect(
      screen.getAllByTestId('multi-select-chip').map((c) => c.textContent)
    ).toEqual(['Travail', 'deleted'])
  })

  it('shows the only selected value even without any option', () => {
    render(
      <MultiSelect options={[]} selected={['deleted']} onChange={jest.fn()} />
    )
    expect(screen.getByRole('combobox')).toHaveTextContent('deleted')
  })

  it('shows the placeholder when nothing is selected', () => {
    render(
      <MultiSelect
        options={coloredOptions}
        selected={[]}
        onChange={jest.fn()}
        placeholder="Pick"
      />
    )
    expect(screen.getByRole('combobox')).toHaveTextContent('Pick')
    expect(screen.queryByTestId('multi-select-color-dot')).toBeNull()
  })

  it('shows the colors in the option list and selects by value', () => {
    const onChange = jest.fn()
    render(
      <MultiSelect options={coloredOptions} selected={[]} onChange={onChange} />
    )
    fireEvent.click(screen.getByRole('combobox'))
    expect(screen.getAllByTestId('multi-select-color-dot')).toHaveLength(2)
    fireEvent.click(screen.getByText('Travail'))
    expect(onChange).toHaveBeenCalledWith(['Work'])
  })
})
