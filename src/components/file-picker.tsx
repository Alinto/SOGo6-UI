'use client'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Upload } from 'lucide-react'
import { memo, useId } from 'react'

interface FilePickerProps {
  /** Name of the field. */
  label: string
  /** Text of the button that opens the file dialog. */
  chooseLabel: string
  /** Shown while no file is chosen. */
  emptyLabel: string
  file: File | null
  accept?: string
  disabled?: boolean
  onChange: (file: File | null) => void
}

/**
 * File field in the language of the app: the native one is drawn by the
 * browser, in the browser's language.
 */
function FilePicker({
  label,
  chooseLabel,
  emptyLabel,
  file,
  accept,
  disabled = false,
  onChange,
}: FilePickerProps) {
  const inputId = useId()
  const fileNameId = useId()

  return (
    <div className="space-y-2 text-sm">
      <span className="block font-medium" aria-hidden="true">
        {label}
      </span>
      <div className="relative flex min-w-0 items-center gap-3 rounded-lg border border-dashed p-3">
        <input
          id={inputId}
          type="file"
          accept={accept}
          aria-label={label}
          aria-describedby={fileNameId}
          disabled={disabled}
          className="peer sr-only"
          onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        />
        <label
          htmlFor={inputId}
          className={cn(
            buttonVariants({ variant: 'outline', size: 'sm' }),
            'peer-focus-visible:ring-ring shrink-0 cursor-pointer peer-focus-visible:ring-2',
            disabled && 'pointer-events-none opacity-50'
          )}
        >
          <Upload aria-hidden="true" className="size-4" />
          {chooseLabel}
        </label>
        <span
          id={fileNameId}
          className={cn('min-w-0 truncate', !file && 'text-muted-foreground')}
        >
          {file?.name ?? emptyLabel}
        </span>
      </div>
    </div>
  )
}

export default memo(FilePicker)
