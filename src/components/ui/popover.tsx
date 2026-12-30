'use client'

import * as PopoverPrimitive from '@radix-ui/react-popover'
import * as React from 'react'

import { setRef } from '@/lib/set-ref'
import { cn } from '@/lib/utils'

const Popover = PopoverPrimitive.Root

const PopoverTrigger = PopoverPrimitive.Trigger

const PopoverAnchor = PopoverPrimitive.Anchor

/**
 * Names a popover after its trigger when it has no name of its own: it is a
 * dialog, which screen readers would announce without saying what it is for.
 */
function nameAfterTrigger(content: HTMLElement) {
  if (
    content.hasAttribute('aria-label') ||
    content.hasAttribute('aria-labelledby')
  ) {
    return
  }
  const trigger = document.querySelector(
    `[aria-controls="${CSS.escape(content.id)}"]`
  )
  if (!trigger) return
  if (!trigger.id) trigger.id = `${content.id}-trigger`
  content.setAttribute('aria-labelledby', trigger.id)
}

const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = 'center', sideOffset = 4, ...props }, ref) => {
  const contentRef = React.useCallback(
    (content: HTMLDivElement | null) => {
      if (content) nameAfterTrigger(content)
      setRef(ref, content)
    },
    [ref]
  )

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={contentRef}
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-(--z-popover) w-72 rounded-md border p-4 shadow-md outline-hidden',
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
})
PopoverContent.displayName = PopoverPrimitive.Content.displayName

export { Popover, PopoverAnchor, PopoverContent, PopoverTrigger }
