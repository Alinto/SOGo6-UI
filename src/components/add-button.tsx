'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Plus } from 'lucide-react'
import { memo, type ComponentProps } from 'react'

type AddButtonProps = Omit<
  ComponentProps<typeof Button>,
  'children' | 'variant' | 'size'
> & {
  /** What the button adds ("Add phone"): its text, and its name on phones. */
  label: string
}

/**
 * The "+ Add …" button of a form field (Add phone, Add label…). On phones
 * only the + shows: the text stays as the accessible name of the button.
 */
function AddButton({
  label,
  className,
  type = 'button',
  ...props
}: AddButtonProps) {
  return (
    <Button
      type={type}
      variant="outline"
      size="sm"
      className={cn('shrink-0 max-md:size-8 max-md:px-0', className)}
      {...props}
    >
      <Plus className="h-4 w-4 md:mr-1" aria-hidden="true" />
      <span className="max-md:sr-only">{label}</span>
    </Button>
  )
}

export default memo(AddButton)
