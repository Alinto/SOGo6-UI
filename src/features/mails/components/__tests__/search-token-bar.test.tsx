import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import SearchTokenBar from '../search-token-bar'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

const keyName = (key: string) => `search.token.${key}.string`

function Host({
  initial,
  onSubmit = jest.fn(),
  labelColor,
  labelTexts,
}: {
  initial: string
  onSubmit?: (value: string) => void
  labelColor?: (value: string) => string | undefined
  labelTexts?: string[]
}) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <SearchTokenBar
        value={value}
        onChange={setValue}
        onSubmit={() => onSubmit(value)}
        labelColor={labelColor}
        labelTexts={labelTexts}
      />
      <output data-testid="query">{value}</output>
    </>
  )
}

const query = () => screen.getByTestId('query').textContent
const chipValues = () =>
  screen.queryAllByRole('textbox', { name: 'search.token.value.string' })
const freeText = () =>
  screen.getByRole('textbox', { name: 'search.token.text.string' })

describe('SearchTokenBar', () => {
  it('shows each criterion as a "Key : value" chip, the free text after', () => {
    render(<Host initial="from:alice invoice subject:budget" />)
    const chips = screen.getAllByTestId('search-token-chip')
    expect(chips).toHaveLength(2)
    expect(chips[0]).toHaveTextContent(keyName('from'))
    expect(
      chipValues().map((input) => (input as HTMLInputElement).value)
    ).toEqual(['alice', 'budget'])
    expect(freeText()).toHaveValue('invoice')
  })

  it('edits a value in place', async () => {
    const user = userEvent.setup()
    render(<Host initial="from:alice" />)
    await user.type(chipValues()[0], 'x')
    expect(query()).toBe('from:alicex')
  })

  it('switches the key of a chip among the known keys', async () => {
    const user = userEvent.setup()
    render(<Host initial="from:alice" />)
    await user.click(
      screen.getByRole('button', { name: 'search.token.change_key.string' })
    )
    await user.click(screen.getByRole('menuitemradio', { name: keyName('to') }))
    expect(query()).toBe('to:alice')
  })

  it('offers only the keys that fit the value', async () => {
    const user = userEvent.setup()
    render(<Host initial="from:alice before:2026-03-12" />)
    const triggers = screen.getAllByRole('button', {
      name: 'search.token.change_key.string',
    })

    await user.click(triggers[0])
    expect(
      screen.getByRole('menuitemradio', { name: keyName('subject') })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitemradio', { name: keyName('after') })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('menuitemradio', { name: keyName('size') })
    ).not.toBeInTheDocument()
    await user.keyboard('{Escape}')

    await user.click(triggers[1])
    expect(
      screen.getByRole('menuitemradio', { name: keyName('after') })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitemradio', { name: keyName('is') })
    ).not.toBeInTheDocument()
  })

  it('gives a known label its color, and only to a label chip', () => {
    const labelColor = (value: string) =>
      value === 'Travail' ? 'rgb(0, 128, 0)' : undefined
    render(
      <Host
        initial="label:Travail label:Inconnu from:Travail"
        labelColor={labelColor}
      />
    )
    const chips = screen.getAllByTestId('search-token-chip')
    const dots = screen.getAllByTestId('search-token-chip-color')
    expect(dots).toHaveLength(1)
    expect(chips[0]).toContainElement(dots[0])
    expect(dots[0]).toHaveStyle({ backgroundColor: 'rgb(0, 128, 0)' })
    expect(chips[1]).toHaveClass('bg-primary/10')
    expect(chips[2]).toHaveClass('bg-primary/10')
  })

  it('sizes a value to its text, a long one shown whole on hover', () => {
    const long = 'a'.repeat(40)
    render(<Host initial={`from:bob subject:${long}`} />)
    const [short, capped] = chipValues()
    // The invisible copy of the value gives the input its width.
    expect(short.previousElementSibling).toHaveTextContent('bob')
    expect(short).not.toHaveAttribute('title')
    expect(capped.parentElement).toHaveClass('max-w-[20ch]')
    expect(capped).toHaveAttribute('title', long)
    expect(capped).toHaveValue(long)
  })

  it('shows one line, and every chip on as many lines as needed while in use', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Host initial="from:alice to:bob subject:budget" />
        <button type="button">elsewhere</button>
      </>
    )
    const bar = screen.getByTestId('search-token-bar')
    expect(bar).not.toHaveAttribute('data-expanded')
    expect(bar).toHaveClass('overflow-hidden')

    await user.click(freeText())
    expect(bar).toHaveAttribute('data-expanded')
    expect(bar).toHaveClass('flex-wrap')
    // Moving between the chips and the text keeps it open.
    await user.click(chipValues()[0])
    expect(bar).toHaveAttribute('data-expanded')

    await user.click(screen.getByRole('button', { name: 'elsewhere' }))
    expect(bar).not.toHaveAttribute('data-expanded')
  })

  it('stays open while a key menu is open', async () => {
    const user = userEvent.setup()
    render(<Host initial="from:alice" />)
    const bar = screen.getByTestId('search-token-bar')
    await user.click(
      screen.getByRole('button', { name: 'search.token.change_key.string' })
    )
    expect(bar).toHaveAttribute('data-expanded')
    await user.click(screen.getByRole('menuitemradio', { name: keyName('to') }))
    expect(bar).toHaveAttribute('data-expanded')
    expect(chipValues()[0]).toHaveFocus()
  })

  it('types a label name with a space in it', async () => {
    const user = userEvent.setup()
    render(<Host initial="" labelTexts={['To Do', 'Travail']} />)
    await user.type(freeText(), 'invoice label:To Do ')
    expect(chipValues()).toHaveLength(1)
    expect(chipValues()[0]).toHaveValue('To Do')
    // The space after the whole name ends the value, as usual.
    expect(freeText()).toHaveFocus()
    await user.keyboard('budget')
    expect(query()).toBe('label:"To Do" invoice budget')
  })

  it('keeps a space in a label value being edited when a label goes on with it', async () => {
    const user = userEvent.setup()
    render(<Host initial="label:To" labelTexts={['To Do']} />)
    await user.click(chipValues()[0])
    await user.keyboard(' Do')
    expect(chipValues()[0]).toHaveValue('To Do')
    expect(query()).toBe('label:"To Do"')
  })

  it('ends a value with a space when no label goes on with it', async () => {
    const user = userEvent.setup()
    render(<Host initial="" labelTexts={['To Do']} />)
    await user.type(freeText(), 'label:Travail x')
    expect(chipValues()[0]).toHaveValue('Travail')
    expect(freeText()).toHaveValue('x')
    await user.clear(freeText())
    await user.type(freeText(), 'from:To x')
    expect(chipValues()[1]).toHaveValue('To')
  })

  it('removes a chip with its button', async () => {
    const user = userEvent.setup()
    render(<Host initial="from:alice is:unread" />)
    await user.click(
      screen.getAllByRole('button', { name: 'search.token.remove.string' })[0]
    )
    expect(query()).toBe('is:unread')
  })

  it('turns a typed key and its colon into a chip to type the value in', async () => {
    const user = userEvent.setup()
    render(<Host initial="" />)
    await user.type(freeText(), 'invoice to:')
    expect(chipValues()).toHaveLength(1)
    expect(chipValues()[0]).toHaveFocus()
    expect(freeText()).toHaveValue('invoice ')
    await user.keyboard('jane ')
    expect(freeText()).toHaveFocus()
    expect(query()).toBe('to:jane invoice')
  })

  it('recognizes a key typed as shown, the space after the colon skipped', async () => {
    const user = userEvent.setup()
    render(<Host initial="" />)
    await user.type(freeText(), `${keyName('label').toUpperCase()}: tutu`)
    expect(screen.getByTestId('search-token-chip')).toHaveTextContent(
      keyName('label')
    )
    expect(chipValues()[0]).toHaveValue('tutu')
    expect(query()).toBe('label:tutu')
  })

  it('turns a pasted criterion into a chip once followed by a space', async () => {
    const user = userEvent.setup()
    render(<Host initial="" />)
    await user.click(freeText())
    await user.paste('invoice to:jane')
    expect(chipValues()).toHaveLength(0)
    await user.type(freeText(), ' ')
    expect(chipValues()).toHaveLength(1)
    expect(query()).toBe('to:jane invoice')
  })

  it('goes back into the last chip with Backspace, and removes it when empty', async () => {
    const user = userEvent.setup()
    render(<Host initial="from:al" />)
    await user.click(freeText())
    await user.keyboard('{Backspace}')
    expect(chipValues()[0]).toHaveFocus()
    await user.keyboard('{Backspace}{Backspace}{Backspace}')
    expect(chipValues()).toHaveLength(0)
    expect(freeText()).toHaveFocus()
  })

  it('leaves a value with a space, on to the free text', async () => {
    const user = userEvent.setup()
    render(<Host initial="from:alice" />)
    await user.click(chipValues()[0])
    await user.keyboard(' foo')
    expect(freeText()).toHaveValue('foo')
    expect(query()).toBe('from:alice foo')
  })

  it.each(['subject', 'in'])(
    'keeps the spaces of a "%s" value, Tab on to the free text',
    async (key) => {
      const user = userEvent.setup()
      render(<Host initial="" />)
      await user.type(freeText(), `${key}:budget mars`)
      expect(chipValues()[0]).toHaveValue('budget mars')
      await user.tab()
      expect(freeText()).toHaveFocus()
      await user.keyboard('foo')
      expect(query()).toBe(`${key}:"budget mars" foo`)
    }
  )

  it('starts a new chip on a key typed after a subject', async () => {
    const user = userEvent.setup()
    render(<Host initial="" />)
    await user.type(freeText(), 'subject:budget mars from:alice foo')
    expect(query()).toBe('subject:"budget mars" from:alice foo')
  })

  it('keeps the spaces of a quoted value until the closing quote', async () => {
    const user = userEvent.setup()
    render(<Host initial="" />)
    await user.type(freeText(), 'from:"Jane Doe" foo')
    expect(chipValues()).toHaveLength(1)
    expect(freeText()).toHaveValue('foo')
    expect(query()).toBe('from:"Jane Doe" foo')
  })

  it('runs the search on Enter, from a chip or the free text', async () => {
    const onSubmit = jest.fn()
    const user = userEvent.setup()
    render(<Host initial="from:alice" onSubmit={onSubmit} />)
    await user.type(chipValues()[0], '{Enter}')
    await user.type(freeText(), 'x{Enter}')
    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(onSubmit).toHaveBeenLastCalledWith('from:alice x')
  })

  it('follows a query changed from outside', () => {
    const { rerender } = render(
      <SearchTokenBar
        value="from:a"
        onChange={jest.fn()}
        onSubmit={jest.fn()}
      />
    )
    rerender(
      <SearchTokenBar
        value="from:a label:Work"
        onChange={jest.fn()}
        onSubmit={jest.fn()}
      />
    )
    expect(chipValues()).toHaveLength(2)
  })
})
