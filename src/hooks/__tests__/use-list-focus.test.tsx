import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import {
  closestKey,
  createListFocusMemory,
  useListFocus,
  type ListFocusMemory,
} from '../use-list-focus'

function List({ initial }: { initial: string[] }) {
  const [items, setItems] = useState(initial)
  const addRef = useRef<HTMLButtonElement>(null)
  const listRef = useListFocus<HTMLUListElement>({ fallbackRef: addRef })
  return (
    <>
      <button ref={addRef}>Add</button>
      <button onClick={() => setItems(items.slice(1))}>Drop first</button>
      {items.length > 0 && (
        <ul ref={listRef}>
          {items.map((item) => (
            <li key={item} data-focus-item={item}>
              <button>{item}</button>
              <button
                onClick={() => setItems(items.filter((i) => i !== item))}
              >{`Remove ${item}`}</button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

const remove = async (name: string) => {
  screen.getByText(`Remove ${name}`).focus()
  await userEvent.keyboard('{Enter}')
}

describe('useListFocus', () => {
  it('goes to the next item, then the previous one, then the fallback', async () => {
    render(<List initial={['a', 'b', 'c']} />)

    await remove('b')
    await waitFor(() => expect(screen.getByText('c')).toHaveFocus())
    await remove('c')
    await waitFor(() => expect(screen.getByText('a')).toHaveFocus())
    await remove('a')
    await waitFor(() => expect(screen.getByText('Add')).toHaveFocus())
  })

  it('leaves the focus alone when the user is elsewhere', async () => {
    render(<List initial={['a', 'b']} />)
    screen.getByText('a').focus()
    screen.getByText('Drop first').focus()
    await userEvent.keyboard('{Enter}')
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(screen.getByText('Drop first')).toHaveFocus()
  })

  it('finds the place again after an item was open on its own page', async () => {
    const memory = createListFocusMemory()
    const Page = ({
      items,
      mem,
    }: {
      items: string[]
      mem: ListFocusMemory
    }) => {
      const ref = useListFocus<HTMLUListElement>({ memory: mem })
      return (
        <ul ref={ref}>
          {items.map((item) => (
            <li key={item} data-focus-item={item}>
              <button>{item}</button>
            </li>
          ))}
        </ul>
      )
    }
    const { unmount } = render(<Page items={['a', 'b', 'c']} mem={memory} />)
    unmount()
    memory.key = 'b'
    memory.isOpen = true

    // Deleted from its page: back in the list, the next one gets the focus.
    render(<Page items={['a', 'c']} mem={memory} />)
    await waitFor(() => expect(screen.getByText('c')).toHaveFocus())
  })

  it('finds no neighbour in unrelated content', () => {
    expect(closestKey('b', ['a', 'b'], ['x', 'y'])).toBeNull()
    expect(closestKey('z', ['a', 'b'], ['a'])).toBeNull()
  })
})
