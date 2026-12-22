import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { mailListFocus } from '../../utils/mail-list-focus'
import { useMailListKeyboard } from '../use-mail-list-keyboard'

const onDelete = jest.fn()
const ids = ['1', '2', '3', '4']

function List({ openId = null }: { openId?: string | null }) {
  const [selected, setSelected] = useState<string[]>([])
  const { currentId, onFocus, onKeyDown } = useMailListKeyboard({
    ids,
    openId,
    selectedIds: selected,
    onSelect: setSelected,
    onDelete,
  })
  return (
    <>
      <ul onFocus={onFocus} onKeyDown={onKeyDown}>
        {ids.map((id) => {
          const tabIndex = id === currentId ? 0 : -1
          return (
            <li key={id} data-focus-item={id}>
              <a href={`#${id}`} tabIndex={tabIndex}>{`Mail ${id}`}</a>
              <button tabIndex={tabIndex}>{`Star ${id}`}</button>
            </li>
          )
        })}
      </ul>
      <input aria-label="field" />
      <output>{selected.join(',')}</output>
    </>
  )
}

const link = (id: string) => screen.getByRole('link', { name: `Mail ${id}` })
const selection = () => screen.getByRole('status').textContent

describe('useMailListKeyboard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mailListFocus.key = null
    mailListFocus.isOpen = false
  })

  it('is one tab stop, with the buttons of the current row only', async () => {
    const user = userEvent.setup()
    render(<List />)

    await user.tab()
    expect(link('1')).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(link('2')).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Star 2' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('textbox')).toHaveFocus()
    await user.tab({ shift: true })
    await user.tab({ shift: true })
    expect(link('2')).toHaveFocus()
  })

  it('moves with the arrows, Home and End, and stops at the ends', async () => {
    const user = userEvent.setup()
    render(<List />)
    await user.tab()

    await user.keyboard('{ArrowUp}')
    expect(link('1')).toHaveFocus()
    await user.keyboard('{End}{ArrowDown}')
    expect(link('4')).toHaveFocus()
    await user.keyboard('{Home}')
    expect(link('1')).toHaveFocus()
    expect(selection()).toBe('')
  })

  it('selects with Space on the row, not on its buttons', async () => {
    const user = userEvent.setup()
    render(<List />)
    await user.tab()

    await user.keyboard(' ')
    expect(selection()).toBe('1')
    await user.keyboard(' ')
    expect(selection()).toBe('')
    await user.tab()
    await user.keyboard(' ')
    expect(selection()).toBe('')
  })

  it('extends and shrinks the selection with Shift, keeping the rest', async () => {
    const user = userEvent.setup()
    render(<List />)
    await user.tab()

    await user.keyboard(' {ArrowDown}{ArrowDown}')
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}')
    expect(selection()).toBe('1,3,4')
    await user.keyboard('{Shift>}{ArrowUp}{ArrowUp}{/Shift}')
    expect(selection()).toBe('1,2,3')
    expect(link('2')).toHaveFocus()
  })

  it('deletes the current mail with Delete, once while held down', async () => {
    const user = userEvent.setup()
    render(<List />)
    await user.tab()

    await user.keyboard('{ArrowDown}{Delete}')
    fireEvent.keyDown(link('2'), { key: 'Delete', repeat: true })
    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onDelete).toHaveBeenCalledWith('2')
  })

  it('leaves the keys typed elsewhere and the browser shortcuts alone', async () => {
    const user = userEvent.setup()
    render(<List />)

    await user.click(screen.getByRole('textbox'))
    await user.keyboard('a {Delete}{ArrowDown}')
    expect(screen.getByRole('textbox')).toHaveValue('a ')
    expect(onDelete).not.toHaveBeenCalled()

    link('1').focus()
    await user.keyboard('{Control>}{End}{/Control}')
    expect(link('1')).toHaveFocus()
  })

  it('starts at the open mail, and follows it', () => {
    const { rerender } = render(<List openId="3" />)
    expect(link('3')).toHaveAttribute('tabindex', '0')
    rerender(<List openId="4" />)
    expect(link('4')).toHaveAttribute('tabindex', '0')
    expect(link('3')).toHaveAttribute('tabindex', '-1')
  })

  it('starts at the mail just closed', () => {
    mailListFocus.key = '2'
    mailListFocus.isOpen = true
    render(<List />)
    expect(link('2')).toHaveAttribute('tabindex', '0')
  })
})
