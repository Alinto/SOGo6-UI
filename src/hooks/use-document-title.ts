'use client'

import { useLayoutEffect, useRef } from 'react'

type TitleEntry = { id: number; title: string; priority: number }

let nextId = 0
let baseTitle: string | null = null
/** Last title written here: anything else comes from the new page. */
let appliedTitle: string | null = null
const entries: TitleEntry[] = []

function winningTitle(): string | null {
  let best: TitleEntry | null = null
  for (const entry of entries) {
    if (
      !best ||
      entry.priority > best.priority ||
      (entry.priority === best.priority && entry.id > best.id)
    ) {
      best = entry
    }
  }
  return best?.title ?? null
}

let observer: MutationObserver | null = null

/**
 * Next writes the page's own title when its metadata arrives, sometimes after
 * ours: put ours back, and keep that one for later.
 */
function watchTitle(isWatching: boolean) {
  if (isWatching === (observer !== null)) return
  if (!isWatching) {
    observer?.disconnect()
    observer = null
    return
  }
  observer = new MutationObserver(() => {
    const title = winningTitle()
    if (!title || document.title === title) return
    if (document.title) baseTitle = document.title
    document.title = title
  })
  observer.observe(document.head, {
    childList: true,
    subtree: true,
    characterData: true,
  })
}

function applyTitle() {
  const next = winningTitle()
  watchTitle(next !== null)
  if (!next) {
    // On a navigation the next page may have set its own title already:
    // only take back the one written here.
    if (baseTitle != null && document.title === appliedTitle) {
      document.title = baseTitle
    }
    baseTitle = null
    appliedTitle = null
    return
  }
  if (baseTitle == null) baseTitle = document.title
  document.title = next
  appliedTitle = next
}

function removeEntry(id: number) {
  const index = entries.findIndex((entry) => entry.id === id)
  if (index >= 0) entries.splice(index, 1)
}

/**
 * Sets `document.title` to `title · SOGo`.
 * Several callers can be mounted together (folder layout and open message).
 * The highest `priority` wins; unmounting it restores the previous one.
 */
export function useDocumentTitle(
  title: string | null | undefined,
  priority = 0
) {
  const idRef = useRef<number | null>(null)

  useLayoutEffect(() => {
    if (!title) {
      if (idRef.current != null) {
        removeEntry(idRef.current)
        idRef.current = null
        applyTitle()
      }
      return
    }

    // As the browser gives it back: `watchTitle` compares the two.
    const formatted = `${title} · SOGo`.replace(/\s+/g, ' ').trim()
    if (idRef.current == null) {
      idRef.current = ++nextId
      entries.push({ id: idRef.current, title: formatted, priority })
    } else {
      const entry = entries.find((item) => item.id === idRef.current)
      if (entry) {
        entry.title = formatted
        entry.priority = priority
      } else {
        entries.push({ id: idRef.current, title: formatted, priority })
      }
    }
    applyTitle()

    const id = idRef.current
    return () => {
      removeEntry(id)
      if (idRef.current === id) idRef.current = null
      applyTitle()
    }
  }, [title, priority])
}
