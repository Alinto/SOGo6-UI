import type { ForwardedRef } from 'react'

/** Passes an element on to a forwarded ref, whichever kind it is. */
export function setRef<T>(ref: ForwardedRef<T>, value: T | null) {
  if (typeof ref === 'function') ref(value)
  else if (ref) ref.current = value
}
