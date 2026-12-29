'use client'

import { useLatest } from '@/hooks/use-latest'
import { useCallback, useRef, useState } from 'react'

type LabelsDraft = {
  taskKey: string
  labels: string[]
  /** A save of this task's labels is still running. */
  saving: boolean
}

function hasSameLabels(a: string[], b: string[]): boolean {
  const first = new Set(a.map((name) => name.toLowerCase()))
  const second = new Set(b.map((name) => name.toLowerCase()))
  return (
    first.size === second.size && [...first].every((name) => second.has(name))
  )
}

/**
 * Labels of the open task, shown and changed at once: the server only gives
 * the new ones back after the save and a reload of the list, and a label
 * checked meanwhile would be added to the old ones, dropping the previous
 * click. The saves of a task run one after the other, so the last choice is
 * the one kept; a failed one goes back to the server's labels.
 */
export function useTaskLabelsDraft(
  taskKey: string,
  serverLabels: string[],
  onSave: (taskKey: string, labels: string[]) => Promise<unknown>
): { labels: string[]; setLabels: (labels: string[]) => void } {
  const [draft, setDraft] = useState<LabelsDraft | null>(null)
  const saveRef = useLatest(onSave)
  // Tasks being saved, with the labels to save next (null: none).
  const runningRef = useRef(new Map<string, string[] | null>())

  // The server caught up: follow it again (state adjusted during render).
  const current = draft?.taskKey === taskKey ? draft : null
  if (
    current &&
    !current.saving &&
    hasSameLabels(current.labels, serverLabels)
  ) {
    setDraft(null)
  }

  const setLabels = useCallback(
    (labels: string[]) => {
      const running = runningRef.current
      setDraft({ taskKey, labels, saving: true })
      if (running.has(taskKey)) {
        running.set(taskKey, labels)
        return
      }

      const saveAll = async () => {
        let next: string[] | null = labels
        let failed = false
        while (next) {
          running.set(taskKey, null)
          try {
            await saveRef.current(taskKey, next)
            failed = false
          } catch {
            // The error is already notified by the mutation.
            failed = true
          }
          next = running.get(taskKey) ?? null
        }
        running.delete(taskKey)
        setDraft((value) => {
          if (value?.taskKey !== taskKey) return value
          return failed ? null : { ...value, saving: false }
        })
      }
      void saveAll()
    },
    [saveRef, taskKey]
  )

  return { labels: current?.labels ?? serverLabels, setLabels }
}
