'use client'

import { useLiveText } from '@/hooks/use-live-text'
import { cn } from '@/lib/utils'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { memo } from 'react'

const spinnerVariants = cva('shrink-0 animate-spin', {
  variants: {
    size: {
      xs: 'h-3 w-3',
      sm: 'h-4 w-4',
      md: 'h-5 w-5',
      lg: 'h-8 w-8',
      xl: 'h-10 w-10',
    },
  },
  defaultVariants: { size: 'sm' },
})

export interface SpinnerProps extends VariantProps<typeof spinnerVariants> {
  className?: string
  /**
   * Translated text announced to screen readers. Leave it out when the
   * spinner sits next to text that already says what is going on (a button
   * label, for instance): the spinner is then decorative.
   */
  label?: string
  'data-testid'?: string
}

/**
 * The one activity indicator of the app: an action in progress (button,
 * dialog, refresh). For a first load of content, use a skeleton instead.
 */
function Spinner({ size, className, label, ...props }: SpinnerProps) {
  const icon = (
    <Loader2
      aria-hidden="true"
      data-slot="spinner"
      className={cn(spinnerVariants({ size }), className)}
      {...(label ? {} : props)}
    />
  )
  if (!label) return icon
  return (
    <span role="status" className="inline-flex" {...props}>
      {icon}
      <LiveLabel label={label} />
    </span>
  )
}

function LiveLabel({ label }: { label: string }) {
  return <span className="sr-only">{useLiveText(label)}</span>
}

export default memo(Spinner)
