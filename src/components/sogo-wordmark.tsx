import { cn } from '@/lib/utils'
import type React from 'react'

/** The SOGo wordmark, tinted with the current text color through a CSS mask
 *  so that it follows the theme (light, dark and accessibility themes). */
export const LOGO_MASK_STYLE: React.CSSProperties = {
  maskImage: 'url(/images/sogo-full.svg)',
  WebkitMaskImage: 'url(/images/sogo-full.svg)',
  maskSize: 'contain',
  WebkitMaskSize: 'contain',
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
  maskPosition: 'left center',
  WebkitMaskPosition: 'left center',
}

/** The wordmark as an image: set its size and color (`text-*`) with `className`. */
export function SogoWordmark({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="SOGo"
      data-testid="sogo-wordmark"
      className={cn('block bg-current', className)}
      style={LOGO_MASK_STYLE}
    />
  )
}
