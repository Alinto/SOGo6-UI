'use client'

import { Link } from '@/lib/i18n/navigation'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { memo, useCallback, useEffect, useRef, type MouseEvent } from 'react'
import type { SettingsNavLink } from '../sidebar/content'
import {
  scrollToSettingsSection,
  useActiveSettingsSection,
} from './settings-scroll'

// Hover is a light tint, active the accent plus an indicator bar (on the
// column layout), like the main sidebar.
const linkClassName =
  'relative flex h-9 shrink-0 items-center gap-2.5 rounded-md px-2.5 text-sm whitespace-nowrap ' +
  'text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground ' +
  'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none [&>svg]:size-4 [&>svg]:shrink-0 ' +
  'data-[active=true]:bg-accent data-[active=true]:text-foreground data-[active=true]:font-medium ' +
  'lg:data-[active=true]:before:bg-primary lg:data-[active=true]:before:absolute lg:data-[active=true]:before:inset-y-2 lg:data-[active=true]:before:left-0 lg:data-[active=true]:before:w-[3px] lg:data-[active=true]:before:rounded-full'

interface SectionLinkProps {
  item: SettingsNavLink
  page: string
  isActive: boolean
}

const SectionLink = memo(function SectionLink({
  item,
  page,
  isActive,
}: SectionLinkProps) {
  const t = useTranslations()

  const onClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      // Ctrl/Cmd/middle click: let the browser open a new tab.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) {
        return
      }
      if (scrollToSettingsSection(page, item.id)) event.preventDefault()
    },
    [page, item.id]
  )

  return (
    <li className="shrink-0">
      <Link
        href={item.url}
        onClick={onClick}
        data-active={isActive}
        aria-current={isActive ? 'location' : undefined}
        className={linkClassName}
      >
        <item.icon aria-hidden="true" />
        <span>{t(item.title)}</span>
      </Link>
    </li>
  )
})

interface SettingsSectionNavProps {
  /** Group page path, without locale: /user_settings/mail */
  page: string
  /** Translated group title, names the navigation landmark. */
  label: string
  items: SettingsNavLink[]
}

/**
 * Second navigation column of a settings group page: one link per section,
 * following the section on screen (scroll spy). A column next to the content
 * from lg up, a horizontal bar on top of it on small screens.
 */
function SettingsSectionNav({ page, label, items }: SettingsSectionNavProps) {
  const active = useActiveSettingsSection()
  const listRef = useRef<HTMLUListElement>(null)
  // Before the page reports its first section, highlight the first one.
  const activeId = active?.page === page ? active.section : items[0]?.id

  // Horizontal bar: keep the active link in view while scrolling the page.
  useEffect(() => {
    const list = listRef.current
    if (!list || list.scrollWidth <= list.clientWidth) return
    const link = list.querySelector<HTMLElement>('[data-active="true"]')
    if (!link) return
    const left = link.offsetLeft - list.offsetLeft
    if (left < list.scrollLeft) {
      list.scrollLeft = left
    } else if (left + link.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = left + link.offsetWidth - list.clientWidth
    }
  }, [activeId])

  if (items.length === 0) return null

  return (
    <nav
      aria-label={label}
      className={cn(
        'bg-background sticky top-0 z-20 border-b',
        'lg:h-[calc(100vh-var(--header-height))] lg:w-56 lg:shrink-0 lg:self-start lg:border-r lg:border-b-0 lg:bg-transparent'
      )}
    >
      <ul
        ref={listRef}
        className="flex gap-1 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-6 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-3 lg:py-8"
      >
        {items.map((item) => (
          <SectionLink
            key={item.id}
            item={item}
            page={page}
            isActive={item.id === activeId}
          />
        ))}
      </ul>
    </nav>
  )
}

export default memo(SettingsSectionNav)
