import { useState } from 'react'

/** Labels shown before the list is unfolded. */
export const COLLAPSED_LABEL_COUNT = 5

/**
 * Folds a long label list: the first labels, then a button for the others.
 * A checked label is always shown, so an active filter is never hidden. A
 * single label is not folded: the button would take its place.
 */
export function useCollapsedLabels<T>(
  labels: T[],
  isChecked: (label: T) => boolean
) {
  const [isExpanded, setIsExpanded] = useState(false)

  const collapsed = labels.filter(
    (label, index) => index < COLLAPSED_LABEL_COUNT || isChecked(label)
  )
  const hiddenCount = labels.length - collapsed.length
  const canFold = hiddenCount > 1

  return {
    visibleLabels: canFold && !isExpanded ? collapsed : labels,
    /** Labels behind the button when the list is folded. */
    hiddenCount,
    isExpanded,
    canFold,
    toggleExpanded: () => setIsExpanded((expanded) => !expanded),
  }
}
