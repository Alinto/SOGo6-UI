'use client'

import {
  MAIL_DENSITY_STORAGE_KEY,
  MAIL_LAYOUT_STORAGE_KEY,
  type MailLayoutMode,
  type MailListDensity,
  restoreMailLayoutPreferences,
} from '@/features/mails/store/mail-layout-slice'
import { useAppDispatch } from '@/lib/redux/hooks'
import { useEffect } from 'react'

const MODES: readonly MailLayoutMode[] = ['full', 'split']
const DENSITIES: readonly MailListDensity[] = ['comfortable', 'compact']

function readStored<T extends string>(
  key: string,
  allowed: readonly T[]
): T | undefined {
  try {
    const value = localStorage.getItem(key)
    return allowed.find((v) => v === value)
  } catch {
    return undefined
  }
}

/** Restores, after mount, the layout and density saved in this browser. */
export function useRestoreMailLayoutPreferences() {
  const dispatch = useAppDispatch()
  useEffect(() => {
    const mode = readStored(MAIL_LAYOUT_STORAGE_KEY, MODES)
    const density = readStored(MAIL_DENSITY_STORAGE_KEY, DENSITIES)
    if (mode || density) {
      dispatch(restoreMailLayoutPreferences({ mode, density }))
    }
  }, [dispatch])
}
