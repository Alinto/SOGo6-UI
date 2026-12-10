'use client'

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { Link, usePathname } from '@/lib/i18n/navigation'
import { useTranslations } from 'next-intl'
import { memo, useCallback, type MouseEvent } from 'react'
import {
  scrollToSettingsSection,
  useActiveSettingsSection,
} from '../components/settings-scroll'
import { useNavGroups, type SettingsNavLink } from './content'

// Hover is a light tint, active is the darker accent plus an indicator bar,
// so the two never look alike. The focus ring uses the foreground colour:
// --sidebar-ring is the sidebar background in the light theme.
const linkClassName =
  'relative h-9 gap-2.5 px-2.5 focus-visible:ring-sidebar-foreground [&>svg]:size-4 ' +
  'data-[active=true]:before:bg-sidebar-foreground data-[active=true]:before:absolute data-[active=true]:before:inset-y-2 data-[active=true]:before:left-0 data-[active=true]:before:w-[3px] data-[active=true]:before:rounded-full ' +
  'group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center'

interface NavLinkProps {
  item: SettingsNavLink
  groupTitle: string
  /** The group page is the current page: the link only scrolls. */
  onGroupPage: boolean
  groupUrl: string
  isActive: boolean
}

const NavLink = memo(function NavLink({
  item,
  groupTitle,
  onGroupPage,
  groupUrl,
  isActive,
}: NavLinkProps) {
  const t = useTranslations()
  const { isMobile, setOpenMobile } = useSidebar()
  const label = t(item.title)

  const onClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (isMobile) setOpenMobile(false)
      // Ctrl/Cmd/middle click: let the browser open a new tab.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) {
        return
      }
      if (onGroupPage && scrollToSettingsSection(groupUrl, item.id)) {
        event.preventDefault()
      }
    },
    [isMobile, setOpenMobile, onGroupPage, groupUrl, item.id]
  )

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={isActive}
        // Shown only when the sidebar is collapsed: "Mail · Labels"
        tooltip={`${groupTitle} · ${label}`}
        className={linkClassName}
      >
        <Link
          href={item.url}
          onClick={onClick}
          aria-current={isActive ? 'location' : undefined}
        >
          <item.icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
})

export function Sidebar() {
  const t = useTranslations()
  const pathname = usePathname()
  const groups = useNavGroups()
  const active = useActiveSettingsSection()

  return (
    <div className="flex flex-col py-1">
      {groups.map((group) => {
        const groupTitle = t(group.title)
        const onGroupPage = pathname === group.url
        // Before the page reports its first section, highlight the first one.
        const activeId =
          active?.page === group.url ? active.section : group.items[0]?.id
        return (
          <SidebarGroup key={group.id} className="py-1.5">
            <SidebarGroupLabel className="text-sidebar-foreground/80 h-7 px-2.5 text-xs font-semibold tracking-wider uppercase">
              {groupTitle}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.id}
                    item={item}
                    groupTitle={groupTitle}
                    onGroupPage={onGroupPage}
                    groupUrl={group.url}
                    isActive={onGroupPage && item.id === activeId}
                  />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )
      })}
    </div>
  )
}

export default memo(Sidebar)
