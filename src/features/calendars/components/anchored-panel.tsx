'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { firstFocusableIn } from '@/lib/a11y/focus'
import { cn } from '@/lib/utils'
import { memo, useMemo, useRef, type ReactNode } from 'react'

/** Where a panel opens: next to a grid event, or to the point clicked. */
export interface PanelAnchor {
  getRect: () => DOMRect
  /** What opened the panel, to give it the focus back; null once it is gone. */
  getOpener?: () => HTMLElement | null
}

/** Anchor on an element; keeps its last place once it is redrawn or removed. */
export function anchorFromElement(element: HTMLElement): PanelAnchor {
  let last = element.getBoundingClientRect()
  // The events of a month cell are not focusable, the button in them is.
  const opener = firstFocusableIn(element) ?? element
  return {
    getRect: () => {
      if (element.isConnected) last = element.getBoundingClientRect()
      return last
    },
    getOpener: () => (opener.isConnected ? opener : null),
  }
}

export function anchorFromBox(
  x: number,
  y: number,
  width = 0,
  height = 0
): PanelAnchor {
  const rect = new DOMRect(x, y, width, height)
  return { getRect: () => rect }
}

interface AnchoredPanelProps {
  open: boolean
  /** Null: nothing to point at (search result, link), centered dialog. */
  anchor: PanelAnchor | null
  /** Accessible name of the panel. */
  label: string
  onClose: () => void
  className?: string
  children: ReactNode
}

/**
 * Card next to what was clicked on large screens, so the grid stays visible;
 * full-screen dialog on mobile.
 */
function AnchoredPanel({
  open,
  anchor,
  label,
  onClose,
  className,
  children,
}: AnchoredPanelProps) {
  const isMobile = useIsMobile()
  const closedFromOutside = useRef(false)
  const virtualRef = useMemo(
    () => ({
      current: {
        getBoundingClientRect: () => anchor?.getRect() ?? new DOMRect(),
      },
    }),
    [anchor]
  )
  const handleOpenChange = (next: boolean) => {
    if (!next) onClose()
  }

  if (isMobile || !anchor) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          hideCloseIcon
          className={cn(
            'flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md',
            'max-sm:top-0 max-sm:left-0 max-sm:h-[100dvh] max-sm:max-h-[100dvh] max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:border-0',
            className
          )}
        >
          <DialogTitle className="sr-only">{label}</DialogTitle>
          <DialogDescription className="sr-only">{label}</DialogDescription>
          {children}
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverAnchor virtualRef={virtualRef} />
      <PopoverContent
        aria-label={label}
        side="right"
        align="start"
        sideOffset={8}
        collisionPadding={12}
        onOpenAutoFocus={() => {
          closedFromOutside.current = false
        }}
        onInteractOutside={() => {
          closedFromOutside.current = true
        }}
        onCloseAutoFocus={() => {
          // No trigger to go back to; a click elsewhere keeps its own focus.
          if (closedFromOutside.current) return
          anchor?.getOpener?.()?.focus({ preventScroll: true })
        }}
        className={cn(
          'flex max-h-[min(38rem,var(--radix-popover-content-available-height))] w-[24rem] flex-col overflow-hidden rounded-xl p-0 shadow-xl',
          className
        )}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}

export default memo(AnchoredPanel)
