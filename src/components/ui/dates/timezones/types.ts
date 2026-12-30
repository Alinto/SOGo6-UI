import type { AriaAttributes } from 'react'

export interface Timezone {
  value: string
  label: string
  offset: string
}

export interface TimezoneSelectProps {
  value?: string
  onValueChange?: (_value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  id?: string
  /** Short text of the closed field instead of the full timezone name. */
  triggerLabel?: string
  /** Accessible name, when no visible label is tied to the field. */
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: AriaAttributes['aria-invalid']
}
