'use client'

import { firstFocusableIn, focusIfLost } from '@/lib/a11y/focus'
import { useCallback, useEffect, useRef, type RefObject } from 'react'

const LAYER =
  '[role="dialog"]:not([aria-modal="false"]), [role="alertdialog"], [role="menu"]'

/** Where the user is in a list. */
export interface ListFocusMemory {
  /** Keys of the items at the last render of the list. */
  keys: string[]
  /** Item that has, or last had, the focus. */
  key: string | null
  /** The item is open on another page: back in the list, focus it. */
  isOpen: boolean
}

export function createListFocusMemory(): ListFocusMemory {
  return { keys: [], key: null, isOpen: false }
}

interface UseListFocusOptions {
  /** Shared memory, to find the place again after leaving the list. */
  memory?: ListFocusMemory
  /** An item is open beside the list: do not look for the focus yet. */
  hasOpenItem?: boolean
  /** Element of an item to focus; the first focusable one by default. */
  target?: string
  /**
   * Focused when no item is left. By default the list if it has a `tabindex`,
   * else what can be focused in it. Needed when the list goes away once empty.
   */
  fallbackRef?: RefObject<HTMLElement | null>
}

/** Closest item still there: the next one, else the previous one. */
export function closestKey(
  key: string,
  previous: string[],
  current: string[]
): string | null {
  const index = previous.indexOf(key)
  if (index === -1) return null
  const left = new Set(current)
  return (
    previous.slice(index + 1).find((item) => left.has(item)) ??
    previous.slice(0, index).findLast((item) => left.has(item)) ??
    null
  )
}

const LIST = '[data-focus-list]'
const ITEM = '[data-focus-item]'

/** Items of this list only, not those of a list nested in one of them. */
const itemsOf = (list: HTMLElement) =>
  Array.from(list.querySelectorAll<HTMLElement>(ITEM)).filter(
    (item) => item.closest(LIST) === list
  )

function itemAround(element: Element, list: HTMLElement) {
  let item = element.closest<HTMLElement>(ITEM)
  while (item && item.closest(LIST) !== list) {
    item = item.parentElement?.closest<HTMLElement>(ITEM) ?? null
  }
  return item
}

/**
 * Keeps the focus in a list when the item that had it goes away (deleted,
 * moved, filtered out): it goes to the next item, else the previous one, else
 * the fallback. Give the returned ref to the list and a unique, stable
 * `data-focus-item` to each item. The list may also hold the "Add" button or
 * field, which then is the fallback.
 */
export function useListFocus<T extends HTMLElement>({
  memory: sharedMemory,
  hasOpenItem = false,
  target,
  fallbackRef,
}: UseListFocusOptions = {}) {
  const ownMemory = useRef<ListFocusMemory | null>(null)
  const listElement = useRef<T | null>(null)

  const getMemory = useCallback(() => {
    if (sharedMemory) return sharedMemory
    ownMemory.current ??= createListFocusMemory()
    return ownMemory.current
  }, [sharedMemory])

  const listRef = useCallback(
    (list: T | null) => {
      listElement.current = list
      if (!list) return
      list.dataset.focusList = ''

      const onFocusIn = (event: FocusEvent) => {
        const item = itemAround(event.target as Element, list)
        if (item) getMemory().key = item.dataset.focusItem ?? null
      }
      const onFocusOut = (event: FocusEvent) => {
        // The user went elsewhere: the list no longer has a focus to keep.
        // Not so for a dialog or menu, which belongs to the item.
        const next = event.relatedTarget as Element | null
        if (sharedMemory || !next || list.contains(next)) return
        const layer = next.closest(LAYER)
        if (layer && !layer.contains(list)) return
        getMemory().key = null
      }

      list.addEventListener('focusin', onFocusIn)
      list.addEventListener('focusout', onFocusOut)
      return () => {
        listElement.current = null
        list.removeEventListener('focusin', onFocusIn)
        list.removeEventListener('focusout', onFocusOut)
      }
    },
    [getMemory, sharedMemory]
  )

  // After every render: the items are read from the page.
  useEffect(() => {
    const list = listElement.current
    // Not shown yet, or replaced by an empty state.
    if (!list && !fallbackRef) return

    const memory = getMemory()
    const keys = list
      ? itemsOf(list).map((item) => item.dataset.focusItem ?? '')
      : []
    const { key, keys: previousKeys } = memory
    memory.keys = keys

    const isRemoved =
      key !== null && previousKeys.includes(key) && !keys.includes(key)
    const isBack = memory.isOpen && !hasOpenItem
    if (isBack) memory.isOpen = false
    if (!isRemoved && !(isBack && key !== null)) return

    if (isRemoved) memory.key = closestKey(key, previousKeys, keys)
    // Other content (another page of the list), not a removal.
    if (memory.key === null && keys.length > 0) return

    focusIfLost(() => {
      const current = listElement.current
      const item = current
        ? itemsOf(current).find((el) => el.dataset.focusItem === memory.key)
        : undefined
      if (item) {
        return target
          ? item.querySelector<HTMLElement>(target)
          : firstFocusableIn(item)
      }
      if (keys.length > 0) return null
      if (fallbackRef?.current || !current) return fallbackRef?.current
      return current.hasAttribute('tabindex')
        ? current
        : firstFocusableIn(current)
    })
  })

  return listRef
}
