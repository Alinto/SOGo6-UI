'use client'

import { useCallback, useState } from 'react'

/**
 * Closing guard of an event form: closes at once when nothing was typed,
 * asks first otherwise. Spread `dialogProps` on `DiscardChangesDialog`.
 */
export function useDiscardGuard(onClose: () => void) {
  const [dirty, setDirty] = useState(false)
  const [asking, setAsking] = useState(false)

  const close = useCallback(() => {
    setAsking(false)
    setDirty(false)
    onClose()
  }, [onClose])

  const requestClose = useCallback(() => {
    if (dirty) setAsking(true)
    else close()
  }, [close, dirty])

  const keepEditing = useCallback(() => setAsking(false), [])

  return {
    setDirty,
    requestClose,
    /** Close without asking: saved, or explicit "Cancel". */
    close,
    dialogProps: { open: asking, onKeepEditing: keepEditing, onDiscard: close },
  }
}
