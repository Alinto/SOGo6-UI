'use client'

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import SelectForm from '@/components/ui/forms/select-form'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'
import type { Control, FieldPath, FieldValues } from 'react-hook-form'

interface SettingsFieldRowProps {
  label: string
  description?: string
  /**
   * The control, already wrapped in <FormControl> (SelectForm wraps itself).
   * Use a Switch for an on/off setting, a select for a choice.
   */
  children: ReactNode
  /**
   * inline: label on the left, control on the right (stacked on mobile).
   * compact: same, but kept on one line on mobile too (switches, small inputs).
   * stacked: control under the label, for wide controls (text, lists).
   */
  layout?: 'inline' | 'compact' | 'stacked'
  /** Width of the control column in inline layout, e.g. "sm:w-60" for a select. */
  controlClassName?: string
  className?: string
}

/** One setting inside a SettingsSection. Render it from a FormField. */
export function SettingsFieldRow({
  label,
  description,
  children,
  layout = 'inline',
  controlClassName,
  className,
}: SettingsFieldRowProps) {
  const inline = layout !== 'stacked'

  return (
    <FormItem
      className={cn(
        'flex flex-col gap-3 space-y-0 px-4 py-4 sm:px-5',
        layout === 'inline' &&
          'sm:flex-row sm:items-center sm:justify-between sm:gap-8',
        layout === 'compact' &&
          'flex-row items-center justify-between gap-4 sm:gap-8',
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        <FormLabel className="leading-snug">{label}</FormLabel>
        {description ? (
          <FormDescription className="text-sm">{description}</FormDescription>
        ) : null}
        <FormMessage />
      </div>
      <div
        className={cn(
          'shrink-0',
          inline && 'flex sm:justify-end',
          controlClassName
        )}
      >
        {children}
      </div>
    </FormItem>
  )
}

interface SettingsFieldProps<T extends FieldValues> {
  control: Control<T>
  name: FieldPath<T>
  label: string
  description?: string
  disabled?: boolean
}

/** On/off setting: a row with a switch on the right. */
export function SettingsSwitchField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  disabled,
}: SettingsFieldProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <SettingsFieldRow
          label={label}
          description={description}
          layout="compact"
        >
          <FormControl>
            <Switch
              ref={field.ref}
              checked={Boolean(field.value)}
              onCheckedChange={field.onChange}
              onBlur={field.onBlur}
              disabled={disabled}
            />
          </FormControl>
        </SettingsFieldRow>
      )}
    />
  )
}

interface SettingsSelectFieldProps<
  T extends FieldValues,
> extends SettingsFieldProps<T> {
  options: { value: string; label: string }[]
}

/** Choice among a few values: a row with a select on the right. */
export function SettingsSelectField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  disabled,
  options,
}: SettingsSelectFieldProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <SettingsFieldRow
          label={label}
          description={description}
          controlClassName="sm:w-60"
        >
          <SelectForm
            value={field.value}
            onValueChange={field.onChange}
            options={options}
            disabled={disabled}
          />
        </SettingsFieldRow>
      )}
    />
  )
}
