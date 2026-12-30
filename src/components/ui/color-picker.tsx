// components/ui/color-picker.tsx
'use client'

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { forwardRef, useId, type AriaAttributes } from 'react'

export const DEFAULT_COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
  '#f59e0b',
  '#6366f1',
  '#000000',
  '#6b7280',
  '#9ca3af',
  '#d1d5db',
  '#ffffff',
]

/** Name of the palette colours; the code itself for any other colour. */
function useColorName() {
  const t = useTranslations('COMPONENTS.color-picker')
  const names: Record<string, string> = {
    '#ef4444': t('colors.red'),
    '#f97316': t('colors.orange'),
    '#eab308': t('colors.yellow'),
    '#22c55e': t('colors.green'),
    '#3b82f6': t('colors.blue'),
    '#8b5cf6': t('colors.purple'),
    '#ec4899': t('colors.pink'),
    '#14b8a6': t('colors.teal'),
    '#f59e0b': t('colors.amber'),
    '#6366f1': t('colors.indigo'),
    '#0ea5e9': t('colors.sky_blue'),
    '#64748b': t('colors.slate'),
    '#000000': t('colors.black'),
    '#6b7280': t('colors.dark_gray'),
    '#9ca3af': t('colors.gray'),
    '#d1d5db': t('colors.light_gray'),
    '#ffffff': t('colors.white'),
  }
  return (color: string) => names[color.toLowerCase()] ?? color
}

interface ColorPickerProps {
  value: string
  onChange: (color: string) => void
  colors?: string[]
  disabled?: boolean
  /** `swatch`: a 36px square; `dot`: a small round chip, for dense lists. */
  variant?: 'swatch' | 'dot'
  /** Offer a free colour (native picker and hex field) under the palette. */
  allowCustom?: boolean
  id?: string
  /** What the colour is for; the name of the chosen colour is added to it. */
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: AriaAttributes['aria-invalid']
}

export const ColorPicker = forwardRef<HTMLButtonElement, ColorPickerProps>(
  function ColorPicker(
    {
      value,
      onChange,
      colors = DEFAULT_COLORS,
      disabled = false,
      variant = 'swatch',
      allowCustom = true,
      id,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
    },
    ref
  ) {
    const t = useTranslations('COMPONENTS.color-picker')
    const colorName = useColorName()
    const customColorId = useId()
    const resolvedValue = value || colors[0]
    const isCurrent = (color: string) =>
      color.toLowerCase() === resolvedValue.toLowerCase()
    const triggerProps = {
      ref,
      id,
      disabled,
      'aria-label': t('value', {
        label: ariaLabel ?? t('label'),
        color: colorName(resolvedValue),
      }),
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
    }
    return (
      <Popover>
        <PopoverTrigger asChild>
          {variant === 'dot' ? (
            <button
              type="button"
              {...triggerProps}
              className="hover:bg-muted focus-visible:ring-ring inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2"
            >
              <span
                className="ring-foreground/10 size-3.5 rounded-full ring-1"
                style={{ backgroundColor: resolvedValue }}
                aria-hidden="true"
              />
            </button>
          ) : (
            <button
              type="button"
              style={{ backgroundColor: resolvedValue }}
              {...triggerProps}
              className="border-input hover:border-border focus:ring-ring inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border transition-colors focus:ring-2 focus:ring-offset-2 focus:outline-none"
            />
          )}
        </PopoverTrigger>
        <PopoverContent
          className={cn('p-3', allowCustom ? 'w-64' : 'w-auto')}
          align="start"
        >
          <div
            role="group"
            aria-label={t('palette')}
            className="grid grid-cols-5 gap-2"
          >
            {colors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => onChange(color)}
                aria-label={colorName(color)}
                aria-pressed={isCurrent(color)}
                style={{ backgroundColor: color }}
                className="border-input hover:border-border focus:ring-ring relative h-8 w-8 rounded-md border-2 transition-all hover:scale-110 focus:ring-2 focus:ring-offset-1 focus:outline-none"
              >
                {isCurrent(color) && (
                  <Check className="absolute inset-0 m-auto h-4 w-4 text-white drop-shadow-md" />
                )}
              </button>
            ))}
          </div>

          {allowCustom && (
            <div className="mt-3 border-t pt-3">
              <p
                id={customColorId}
                className="text-muted-foreground mb-2 text-xs"
              >
                {' '}
                {t('custom-color')}
              </p>
              <div className="flex items-center gap-2">
                <div
                  className="border-input relative h-8 w-8 shrink-0 cursor-pointer overflow-hidden rounded-md border-2"
                  style={{ backgroundColor: resolvedValue }}
                >
                  <input
                    type="color"
                    aria-labelledby={customColorId}
                    value={resolvedValue}
                    onChange={(e) => onChange(e.target.value)}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </div>
                <input
                  type="text"
                  aria-label={t('hex')}
                  value={resolvedValue}
                  onChange={(e) => {
                    const val = e.target.value
                    if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) onChange(val)
                  }}
                  className="h-8 w-full rounded-md border border-gray-300 px-2 font-mono text-xs focus:ring-2 focus:ring-gray-400 focus:outline-none"
                  maxLength={7}
                />
              </div>
            </div>
          )}
        </PopoverContent>
      </Popover>
    )
  }
)
