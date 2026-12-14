'use client'

import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { memo, useId, type ReactNode } from 'react'
import { useSettingsBlock } from './settings-save-context'

export function getQueryErrorStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    return (error as { status: number }).status
  }
  return undefined
}

interface SettingsBlockProps {
  /** Defaults to the section given by the group page (its sidebar entry). */
  id?: string
  title?: string
  description?: string
  /** Buttons shown on the right of the title, such as "Add". */
  actions?: ReactNode
  error?: unknown
  isLoading?: boolean
  /** Shown on a 403 (feature disabled on the server); defaults to loadFailedMessage. */
  featureDisabledMessage?: string
  loadFailedMessage?: string
  skeleton?: ReactNode
  children?: ReactNode
  className?: string
}

/**
 * One section of a settings group page: an anchor target with an h2 title,
 * then its loading state, its error or its content. Its title is the label
 * of its sidebar entry, so the two always match.
 */
function SettingsBlock({
  id,
  title,
  description,
  actions,
  error,
  isLoading = false,
  featureDisabledMessage,
  loadFailedMessage,
  skeleton,
  children,
  className,
}: SettingsBlockProps) {
  const settingsT = useTranslations('US_USER_SETTINGS')
  const block = useSettingsBlock()
  const headingId = useId()
  const sectionId = id ?? block?.id
  const heading = title ?? block?.title

  let content = children
  if (error) {
    const fallback = loadFailedMessage ?? settingsT('errors.load_failed.string')
    content = (
      <div
        role="alert"
        className="border-destructive/50 bg-destructive/10 text-destructive rounded-xl border px-4 py-3 text-sm"
      >
        {getQueryErrorStatus(error) === 403 && featureDisabledMessage
          ? featureDisabledMessage
          : fallback}
      </div>
    )
  } else if (isLoading) {
    content = skeleton
  }

  return (
    <section
      id={sectionId}
      aria-labelledby={headingId}
      // Focus target of the sidebar links (scrollToSettingsSection)
      tabIndex={-1}
      className={cn(
        'scroll-mt-18 space-y-5 outline-none lg:scroll-mt-6',
        className
      )}
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2
            id={headingId}
            className="text-lg font-semibold tracking-tight text-balance"
          >
            {heading}
          </h2>
          {description ? (
            <p className="text-muted-foreground text-sm leading-relaxed">
              {description}
            </p>
          ) : null}
        </div>
        {actions && !error && !isLoading ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </header>
      {content}
    </section>
  )
}

export default memo(SettingsBlock)
