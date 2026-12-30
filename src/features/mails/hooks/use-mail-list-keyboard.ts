import { useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { mailListFocus } from '../utils/mail-list-focus'

const ROW = '[data-focus-item]'
const ROW_LINK = 'a[href]'

interface UseMailListKeyboardArgs {
  /** Ids of the listed mails, in order. */
  ids: string[]
  /** The mail open beside the list. */
  openId: string | null
  selectedIds: string[]
  onSelect: (ids: string[]) => void
  onDelete: (id: string) => void
}

const rowOf = (target: EventTarget) =>
  (target as Element).closest<HTMLElement>(ROW)

/**
 * Keyboard use of the mail list, which is a single tab stop: arrows, Home and
 * End move from row to row (with Shift, they extend the selection), Space
 * selects, Delete deletes. Enter is left to the link of the row. Rows are the
 * `data-focus-item` elements, as for `useListFocus`.
 */
export function useMailListKeyboard({
  ids,
  openId,
  selectedIds,
  onSelect,
  onDelete,
}: UseMailListKeyboardArgs) {
  // Back from a mail, its row is the tab stop again.
  const [focusedId, setFocusedId] = useState<string | null>(() =>
    mailListFocus.isOpen ? mailListFocus.key : null
  )
  const [lastOpenId, setLastOpenId] = useState(openId)
  if (openId !== lastOpenId) {
    setLastOpenId(openId)
    if (openId) setFocusedId(openId)
  }

  const currentId =
    [focusedId, openId].find((id) => id !== null && ids.includes(id)) ??
    ids[0] ??
    null

  // Selection being extended with Shift: valid as long as the focus and the
  // selection are the ones it left.
  const extension = useRef<{
    anchor: string
    base: string[]
    id: string
    result: string[]
  } | null>(null)

  const extendSelection = (fromId: string, toId: string) => {
    const previous = extension.current
    const isContinued =
      previous?.id === fromId && previous.result === selectedIds
    const anchor = isContinued ? previous.anchor : fromId
    const base = isContinued ? previous.base : selectedIds
    const [start, end] = [ids.indexOf(anchor), ids.indexOf(toId)].sort(
      (a, b) => a - b
    )
    const result = ids.filter(
      (id, index) => (index >= start && index <= end) || base.includes(id)
    )
    extension.current = { anchor, base, id: toId, result }
    onSelect(result)
  }

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    const id = rowOf(event.target)?.dataset.focusItem
    if (id) setFocusedId(id)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const id = rowOf(event.target)?.dataset.focusItem
    const index = id === undefined ? -1 : ids.indexOf(id)
    if (id === undefined || index === -1) return

    const moves: Record<string, number> = {
      ArrowDown: Math.min(index + 1, ids.length - 1),
      ArrowUp: Math.max(index - 1, 0),
      Home: 0,
      End: ids.length - 1,
    }
    if (event.key in moves) {
      event.preventDefault()
      const nextId = ids[moves[event.key]]
      if (event.shiftKey) extendSelection(id, nextId)
      Array.from(event.currentTarget.querySelectorAll<HTMLElement>(ROW))
        .find((row) => row.dataset.focusItem === nextId)
        ?.querySelector<HTMLElement>(ROW_LINK)
        ?.focus()
      return
    }

    // On the buttons of the row, Space presses them.
    if (event.key === ' ' && (event.target as Element).closest(ROW_LINK)) {
      event.preventDefault()
      onSelect(
        selectedIds.includes(id)
          ? selectedIds.filter((selected) => selected !== id)
          : [...selectedIds, id]
      )
      return
    }

    // Not while held down: the focus moves on to the next mail.
    if (event.key === 'Delete' && !event.shiftKey && !event.repeat) {
      event.preventDefault()
      onDelete(id)
    }
  }

  return { currentId, onFocus, onKeyDown }
}
