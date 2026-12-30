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

interface ColorPickerProps {
  value: string
  onChange: (color: string) => void
  colors?: string[]
  disabled?: boolean
  /** `swatch`: a 36px square; `dot`: a small round chip, for dense lists. */
  variant?: 'swatch' | 'dot'
  /** Offer a free colour (native picker and hex field) under the palette. */
  allowCustom?: boolean
  /** Accessible name of the button that opens the palette. */
  label?: string
}

export function ColorPicker({
  value,
  onChange,
  colors = DEFAULT_COLORS,
  disabled = false,
  variant = 'swatch',
  allowCustom = true,
  label,
}: ColorPickerProps) {
  const t = useTranslations('COMPONENTS.color-picker')
  const resolvedValue = value || colors[0]
  const isCurrent = (color: string) =>
    color.toLowerCase() === resolvedValue.toLowerCase()
  return (
    <Popover>
      <PopoverTrigger asChild>
        {variant === 'dot' ? (
          <button
            type="button"
            disabled={disabled}
            aria-label={label}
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
            disabled={disabled}
            aria-label={label}
            className="border-input hover:border-border focus:ring-ring inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border transition-colors focus:ring-2 focus:ring-offset-2 focus:outline-none"
          />
        )}
      </PopoverTrigger>
      <PopoverContent
        className={cn('p-3', allowCustom ? 'w-64' : 'w-auto')}
        align="start"
      >
        <div className="grid grid-cols-5 gap-2">
          {colors.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => onChange(color)}
              aria-label={color}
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
            <p className="text-muted-foreground mb-2 text-xs">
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
                  value={resolvedValue}
                  onChange={(e) => onChange(e.target.value)}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
              <input
                type="text"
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
