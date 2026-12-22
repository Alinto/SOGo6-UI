import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { TimezoneSelect } from '../timezone-select'

// jsdom has no layout: give the virtualized list a size.
jest.mock('react-virtualized', () => ({
  ...jest.requireActual('react-virtualized'),
  AutoSizer: ({
    children,
  }: {
    children: (size: { height: number; width: number }) => ReactNode
  }) => children({ height: 280, width: 300 }),
}))

const ZONES = ['UTC', 'Europe/Paris', 'Europe/Prague', 'Asia/Tokyo']

const activeOption = () => {
  const id = screen
    .getByRole('combobox', { name: 'search' })
    .getAttribute('aria-activedescendant')
  return id ? document.getElementById(id) : null
}

describe('TimezoneSelect', () => {
  beforeEach(() => {
    jest.spyOn(Intl, 'supportedValuesOf').mockReturnValue(ZONES)
  })
  afterEach(() => jest.restoreAllMocks())

  const setup = (value = 'Europe/Paris') => {
    const onValueChange = jest.fn()
    render(
      <>
        <label htmlFor="tz">Time zone</label>
        <TimezoneSelect
          id="tz"
          value={value}
          onValueChange={onValueChange}
          aria-describedby="help"
        />
        <p id="help">Used for events</p>
      </>
    )
    return {
      onValueChange,
      trigger: screen.getByRole('combobox', { name: 'Time zone' }),
    }
  }

  it('is tied to its label and description, and shows its value', () => {
    const { trigger } = setup()
    expect(trigger).toHaveAccessibleDescription('Used for events')
    expect(trigger).toHaveTextContent('Europe/Paris')
  })

  it('searches and picks a time zone with the keyboard only', async () => {
    const { trigger, onValueChange } = setup()
    trigger.focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('combobox', { name: 'search' })).toHaveFocus()
    expect(activeOption()).toHaveTextContent('Europe/Paris')

    await userEvent.keyboard('europe{ArrowDown}{ArrowDown}')
    expect(screen.getAllByRole('option')).toHaveLength(2)
    expect(activeOption()).toHaveTextContent('Europe/Prague')

    await userEvent.keyboard('{Enter}')
    expect(onValueChange).toHaveBeenCalledWith('Europe/Prague')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('closes with Escape without changing the value', async () => {
    const { trigger, onValueChange } = setup()
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(onValueChange).not.toHaveBeenCalled()
    expect(trigger).toHaveFocus()
  })

  it('still picks a time zone with the mouse', async () => {
    const { trigger, onValueChange } = setup()
    await userEvent.click(trigger)
    await userEvent.click(screen.getByRole('option', { name: /Tokyo/ }))
    expect(onValueChange).toHaveBeenCalledWith('Asia/Tokyo')
  })
})
