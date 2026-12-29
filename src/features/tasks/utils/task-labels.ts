import type { Task } from '../tasks-types'

/** A label as the server compares it: trimmed, without case or accents. */
function foldLabel(label: string): string {
  return label
    .trim()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/**
 * True when the task has at least one of the labels (OR), compared without
 * case, accents or surrounding spaces like the server label filter. An empty
 * list keeps every task.
 */
export function taskHasAnyLabel(
  task: Pick<Task, 'categories'>,
  labels: string[]
): boolean {
  const wanted = new Set(labels.map(foldLabel).filter(Boolean))
  if (wanted.size === 0) return true
  return (task.categories ?? []).some((label) => wanted.has(foldLabel(label)))
}
