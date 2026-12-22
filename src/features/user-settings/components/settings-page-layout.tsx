'use client'

import { cn } from '@/lib/utils'
import { memo, useId, type ReactNode } from 'react'
import { useSettingsBlock } from './settings-save-context'

/*
 * Shared template of the settings pages:
 *
 *   <SettingsPageShell>                     (SettingsGroupPage)
 *     <SettingsPageHeader title description />
 *     <SettingsBlock>                       (one per sidebar entry)
 *       <SettingsSection title description> (a titled card)
 *         <SettingsFieldRow ... />           (one row per setting)
 *       </SettingsSection>
 *       <SettingsFormActionBar ... />        (feeds the page save bar)
 *     </SettingsBlock>
 *   </SettingsPageShell>
 */

interface SettingsPageShellProps {
  children: ReactNode
  className?: string
}

/** Same width and margins on every settings page. */
export const SettingsPageShell = memo(function SettingsPageShell({
  children,
  className,
}: SettingsPageShellProps) {
  return (
    <div
      className={cn(
        'w-full max-w-3xl space-y-8 px-4 py-6 sm:px-6 lg:py-8',
        className
      )}
    >
      {children}
    </div>
  )
})

interface SettingsPageHeaderProps {
  title: string
  /** Sidebar group of the page ("Mail"), shown above a short title ("General"). */
  eyebrow?: string
  description?: string
  actions?: ReactNode
  className?: string
}

/** The page's only h1, with a one-line description. */
export const SettingsPageHeader = memo(function SettingsPageHeader({
  title,
  eyebrow,
  description,
  actions,
  className,
}: SettingsPageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between',
        className
      )}
    >
      <div className="space-y-1">
        {eyebrow ? (
          <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description ? (
          <p className="text-muted-foreground text-sm leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </header>
  )
})

interface SettingsSectionProps {
  title: string
  description?: string
  /** Buttons on the right of the title, such as "Add". */
  actions?: ReactNode
  children: ReactNode
  className?: string
}

/**
 * A titled group of settings rows, drawn as one bordered card. Its title is an
 * h2 on its own page, an h3 inside a section of a group page.
 */
export const SettingsSection = memo(function SettingsSection({
  title,
  description,
  actions,
  children,
  className,
}: SettingsSectionProps) {
  const titleId = useId()
  const Heading = useSettingsBlock() ? 'h3' : 'h2'

  return (
    <div
      // A group, not a region: a page has dozens of these cards.
      role="group"
      aria-labelledby={titleId}
      className={cn('space-y-3', className)}
    >
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <Heading id={titleId} className="text-sm font-semibold">
            {title}
          </Heading>
          {description ? (
            <p className="text-muted-foreground text-sm">{description}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </div>
      <div className="bg-card divide-y rounded-xl border">{children}</div>
    </div>
  )
})
