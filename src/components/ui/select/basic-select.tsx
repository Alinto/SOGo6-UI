import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import * as React from 'react'

interface BasicSelectProps {
  options: { value: string; label: string }[]
  value?: string
  onChange?: (_value: string) => void
  placeholder?: string
  multiple?: false
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
}

export const BasicSelect = React.forwardRef<
  HTMLButtonElement,
  BasicSelectProps
>(function BasicSelect(
  {
    options,
    value,
    onChange,
    placeholder,
    id,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
  },
  ref
) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        ref={ref}
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
})
