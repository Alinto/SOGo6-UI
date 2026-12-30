import { useLayoutEffect, useState } from 'react'

/**
 * Names a button "label value": a <label> or an aria-label alone would hide
 * the value that the button shows. Returns its `aria-labelledby`.
 */
export function useLabelWithValue(
  buttonId: string,
  valueId: string,
  ariaLabel?: string
): string | undefined {
  const [labelId, setLabelId] = useState<string>()

  useLayoutEffect(() => {
    const button = document.getElementById(buttonId) as HTMLButtonElement | null
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the label is only known from the DOM
    setLabelId(button?.labels?.[0]?.id || undefined)
  }, [buttonId])

  // An element that references itself is read by its aria-label.
  if (ariaLabel) return `${buttonId} ${valueId}`
  return labelId ? `${labelId} ${valueId}` : undefined
}
