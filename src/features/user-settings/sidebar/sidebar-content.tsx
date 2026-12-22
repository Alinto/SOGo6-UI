'use client'

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarInput,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { Link, usePathname } from '@/lib/i18n/navigation'
import { Search } from 'lucide-react'
import { useTranslations } from 'next-intl'
import {
  memo,
  useCallback,
  useId,
  useMemo,
  useState,
  type ChangeEvent,
  type MouseEvent,
} from 'react'
import {
  scrollSettingsToTop,
  scrollToSettingsSection,
} from '../components/settings-scroll'
import {
  useNavGroups,
  type SettingsNavGroup,
  type SettingsNavLink,
} from './content'

// Hover is a light tint, active is the darker accent plus an indicator bar,
// so the two never look alike. The focus ring uses the foreground colour:
// --sidebar-ring is the sidebar background in the light theme.
const linkClassName =
  'relative h-9 gap-2.5 px-2.5 focus-visible:ring-sidebar-foreground [&>svg]:size-4 ' +
  'data-[active=true]:before:bg-sidebar-foreground data-[active=true]:before:absolute data-[active=true]:before:inset-y-2 data-[active=true]:before:left-0 data-[active=true]:before:w-[3px] data-[active=true]:before:rounded-full ' +
  'group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center'

/** Ctrl/Cmd/Shift/middle click: let the browser open a new tab. */
const opensNewTab = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0

/** Lower case, without accents: "Préférences" matches "prefer". */
export const normalizeSearch = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

interface GroupLinkProps {
  group: SettingsNavGroup
  isActive: boolean
}

const GroupLink = memo(function GroupLink({ group, isActive }: GroupLinkProps) {
  const t = useTranslations()
  const { isMobile, setOpenMobile } = useSidebar()
  const label = t(group.title)

  const onClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (isMobile) setOpenMobile(false)
      // Already on the group page: back to its top instead of keeping the
      // current section.
      if (isActive && !opensNewTab(event)) {
        event.preventDefault()
        scrollSettingsToTop(group.url, group.items[0]?.id)
      }
    },
    [isMobile, setOpenMobile, isActive, group]
  )

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={isActive}
        // Shown only when the sidebar is collapsed
        tooltip={label}
        className={linkClassName}
      >
        <Link
          href={group.url}
          onClick={onClick}
          aria-current={isActive ? 'page' : undefined}
        >
          <group.icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
})

interface SearchResult {
  group: SettingsNavGroup
  item: SettingsNavLink
}

interface ResultLinkProps extends SearchResult {
  onGroupPage: boolean
  onDone: () => void
}

const ResultLink = memo(function ResultLink({
  group,
  item,
  onGroupPage,
  onDone,
}: ResultLinkProps) {
  const t = useTranslations()
  const { isMobile, setOpenMobile } = useSidebar()

  const onClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (opensNewTab(event)) return
      if (isMobile) setOpenMobile(false)
      if (onGroupPage && scrollToSettingsSection(group.url, item.id)) {
        event.preventDefault()
      }
      onDone()
    },
    [isMobile, setOpenMobile, onGroupPage, group.url, item.id, onDone]
  )

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild className={`${linkClassName} h-auto py-1.5`}>
        <Link href={item.url} onClick={onClick}>
          <item.icon aria-hidden="true" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{t(item.title)}</span>
            <span className="text-sidebar-foreground/70 truncate text-xs">
              {t(group.title)}
            </span>
          </span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
})

/**
 * Main settings sidebar: a title, a search field over every section, and one
 * link per group page (Account, Mail, Calendar, Contacts). The sections of a
 * group are listed by the group page itself, in a second column
 * (SettingsSectionNav). Title and search are hidden in the collapsed sidebar.
 */
export function Sidebar() {
  const t = useTranslations()
  const pathname = usePathname()
  const groups = useNavGroups()
  const [query, setQuery] = useState('')
  const titleId = useId()
  const searchId = useId()

  const search = normalizeSearch(query)
  const results = useMemo<SearchResult[]>(() => {
    if (!search) return []
    return groups.flatMap((group) => {
      const groupMatches = normalizeSearch(t(group.title)).includes(search)
      return group.items
        .filter(
          (item) =>
            groupMatches || normalizeSearch(t(item.title)).includes(search)
        )
        .map((item) => ({ group, item }))
    })
  }, [groups, search, t])

  const onChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value),
    []
  )
  const clear = useCallback(() => setQuery(''), [])

  return (
    <SidebarGroup className="py-2">
      <div className="flex flex-col gap-3 pt-1 pb-3 group-data-[collapsible=icon]:hidden">
        <h2 id={titleId} className="px-2.5 text-lg font-semibold">
          {t('US_SIDEBAR.title.string')}
        </h2>
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            {t('US_SIDEBAR.search.placeholder.string')}
          </label>
          <Search
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
          />
          <SidebarInput
            id={searchId}
            type="search"
            value={query}
            onChange={onChange}
            onKeyDown={(event) => event.key === 'Escape' && clear()}
            placeholder={t('US_SIDEBAR.search.placeholder.string')}
            autoComplete="off"
            // The sidebar text colour is white on the teal theme: set the
            // field's own colours. Icon and text line up with the links.
            className="text-foreground placeholder:text-muted-foreground caret-foreground border-sidebar-border focus-visible:ring-sidebar-foreground h-9 pl-9 focus-visible:ring-2 focus-visible:ring-offset-0"
          />
        </div>
      </div>
      <SidebarGroupContent>
        {/* Always rendered: screen readers only announce changes. */}
        <span role="status" className="sr-only">
          {search
            ? t('US_SIDEBAR.search.results.string', { count: results.length })
            : null}
        </span>
        {search ? (
          results.length > 0 ? (
            <SidebarMenu className="gap-0.5">
              {results.map(({ group, item }) => (
                <ResultLink
                  key={`${group.id}-${item.id}`}
                  group={group}
                  item={item}
                  onGroupPage={pathname === group.url}
                  onDone={clear}
                />
              ))}
            </SidebarMenu>
          ) : (
            <p className="text-sidebar-foreground/80 px-2.5 py-2 text-sm">
              {t('US_SIDEBAR.search.no_results.string')}
            </p>
          )
        ) : (
          <SidebarMenu className="gap-0.5" aria-labelledby={titleId}>
            {groups.map((group) => (
              <GroupLink
                key={group.id}
                group={group}
                isActive={pathname === group.url}
              />
            ))}
          </SidebarMenu>
        )}
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

export default memo(Sidebar)
