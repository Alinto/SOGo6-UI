'use client'

import type { PreferenceLabel } from '@/components/labels/label-utils'
import { createContext, useContext, type ReactNode } from 'react'

/**
 * Contact labels of the user preferences, shared with every row of the list
 * so each row does not read the preferences itself. Without a provider no
 * label is known: the labels of a contact are drawn as unknown (grey).
 */
const ContactLabelsContext = createContext<PreferenceLabel[]>([])

export function ContactLabelsProvider({
  labels,
  children,
}: {
  labels: PreferenceLabel[]
  children: ReactNode
}) {
  return (
    <ContactLabelsContext.Provider value={labels}>
      {children}
    </ContactLabelsContext.Provider>
  )
}

export function useContactPreferenceLabels(): PreferenceLabel[] {
  return useContext(ContactLabelsContext)
}
