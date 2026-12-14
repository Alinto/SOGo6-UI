'use client'
import SelectForm from '@/components/ui/forms/select-form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useTranslations } from 'next-intl'

interface ReminderPickerProps {
  value: string
  onChange: (value: string) => void
  /**
   * Render outside a react-hook-form form (e.g. inline editing). The default
   * variant wraps its trigger in `FormControl`, which needs a form context.
   */
  standalone?: boolean
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

export function ReminderPicker({
  value,
  onChange,
  standalone = false,
  disabled = false,
  className,
  'aria-label': ariaLabel,
}: ReminderPickerProps) {
  const t = useTranslations('COMPONENTS')
  const options = [
    { value: '-1', label: t('duration-picker.noReminder') },
    { value: '5', label: t('duration-picker.5min') },
    { value: '10', label: t('duration-picker.10min') },
    { value: '15', label: t('duration-picker.15min') },
    { value: '30', label: t('duration-picker.30min') },
    { value: '45', label: t('duration-picker.45min') },
    { value: '60', label: t('duration-picker.1h') },
    { value: '120', label: t('duration-picker.2h') },
    { value: '300', label: t('duration-picker.5h') },
    { value: '900', label: t('duration-picker.15h') },
    { value: '1440', label: t('duration-picker.1d') },
    { value: '2880', label: t('duration-picker.2d') },
    { value: '10080', label: t('duration-picker.1w') },
  ]

  if (!standalone) {
    return (
      <SelectForm
        onValueChange={onChange}
        value={value}
        options={options}
        disabled={disabled}
      />
    )
  }

  const selected = options.some((option) => option.value === value)
    ? value
    : '-1'
  return (
    <Select value={selected} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className={className} aria-label={ariaLabel}>
        <SelectValue />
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
}
