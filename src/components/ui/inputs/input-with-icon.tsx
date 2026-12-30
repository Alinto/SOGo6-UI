import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import React from 'react'

const InputWithIcon = (
  props: React.ComponentPropsWithoutRef<'input'> & {
    onActionClick?: () => void
    ActionComponent: React.ReactElement
    iconClassName?: string
    /** Accessible name of the action button (it only shows an icon). */
    actionLabel?: string
  }
) => {
  const {
    onActionClick,
    ActionComponent,
    iconClassName,
    actionLabel,
    ...inputProps
  } = props
  return (
    <div className="relative">
      <Input {...inputProps} />
      <Button
        type="button"
        variant="ghost"
        className={cn(
          'absolute top-1/2 right-0 h-9 w-9 -translate-y-1/2 rounded-md hover:bg-transparent focus-visible:ring-0',
          iconClassName || 'hover:text-foreground'
        )}
        aria-label={actionLabel}
        onClick={onActionClick}
      >
        {ActionComponent}
      </Button>
    </div>
  )
}

export { InputWithIcon }
