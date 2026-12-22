'use client'

import { useLiveText } from '@/hooks/use-live-text'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import React, { memo } from 'react'

interface LoadingRegionProps {
  children: React.ReactNode
  className?: string
  /** Translated text for screen readers; defaults to "Loading…". */
  label?: string
  /**
   * Show the skeleton at once instead of after the short delay that avoids a
   * flash on fast loads. Use it where the skeleton replaces visible content.
   */
  immediate?: boolean
  'data-testid'?: string
}

/**
 * Wrapper of every skeleton: announces the loading state once to screen
 * readers, marks the region busy, and fades the skeleton in after ~200 ms so
 * a fast load shows no flash.
 */
function LoadingRegion({
  children,
  className,
  label,
  immediate = false,
  ...props
}: LoadingRegionProps) {
  const t = useTranslations('COMMONS')
  const status = useLiveText(label ?? t('loading.string'))

  return (
    <div
      data-slot="loading-region"
      className={cn('relative flex min-h-0 w-full flex-col', className)}
      {...props}
    >
      {/* The status stays outside the busy region so it is announced. */}
      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
      <div
        aria-busy="true"
        className={cn(
          'flex min-h-0 w-full flex-1 flex-col',
          !immediate && 'animate-skeleton-in'
        )}
      >
        {children}
      </div>
    </div>
  )
}

export default memo(LoadingRegion)
