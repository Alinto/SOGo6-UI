'use client'

import { useProfile } from '@/features/user-profile'
import type { LucideIcon } from 'lucide-react'
import {
  AtSign,
  Bell,
  BookUser,
  Calendar,
  CalendarDays,
  CircleUser,
  Contact,
  Filter,
  Forward,
  KeyRound,
  Mail,
  MountainSnow,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  TreePalm,
  User,
} from 'lucide-react'
import { useMemo } from 'react'
import { SETTINGS_GROUPS, type SettingsGroupId } from '../settings-groups'

export interface SettingsNavLink {
  /** Section id: the anchor of the section in its group page. */
  id: string
  title: string
  url: string
  icon: LucideIcon
}

export interface SettingsNavGroup {
  id: SettingsGroupId
  title: string
  /** Shown in the main sidebar, which lists the groups only. */
  icon: LucideIcon
  /** The group page. */
  url: string
  items: SettingsNavLink[]
}

type Item = Omit<SettingsNavLink, 'url'>

/** Absence icon by season: a palm tree from April to September, a snowy
 * mountain from October to March. */
export function vacationIcon(date = new Date()): LucideIcon {
  const month = date.getMonth()
  return month >= 3 && month <= 8 ? TreePalm : MountainSnow
}

const when = (condition: boolean, item: Item): Item[] =>
  condition ? [item] : []

const group = (
  id: SettingsGroupId,
  title: string,
  icon: LucideIcon,
  items: Item[]
): SettingsNavGroup => ({
  id,
  title,
  icon,
  url: SETTINGS_GROUPS[id],
  items: items.map((item) => ({
    ...item,
    url: `${SETTINGS_GROUPS[id]}#${item.id}`,
  })),
})

/**
 * Settings navigation: one group per page, one link per section of that page.
 * The main sidebar lists the groups, the group page lists its sections in a
 * second column. Every group has an icon so the collapsed sidebar can show it. Sections the
 * server disables are left out, here and on the page.
 */
export function useNavGroups(): SettingsNavGroup[] {
  const {
    forwardEnabled,
    vacationEnabled,
    mailFilteringEnabled,
    notifyEnabled,
    passwordChangeEnabled,
    mfaAvailable,
    smimeEnabled,
    pgpEnabled,
  } = useProfile()

  return useMemo(
    () => [
      group('account', 'US_SIDEBAR.groups.account.string', CircleUser, [
        { id: 'profile', title: 'US_SIDEBAR.items.profile.string', icon: User },
        // Password change and MFA each have their own flag
        ...when(passwordChangeEnabled || mfaAvailable, {
          id: 'security',
          title: 'US_SIDEBAR.items.security.string',
          icon: ShieldCheck,
        }),
        {
          id: 'preferences',
          title: 'US_SIDEBAR.items.preferences.string',
          icon: SlidersHorizontal,
        },
      ]),
      group('mail', 'US_SIDEBAR.groups.mail.string', Mail, [
        {
          id: 'general',
          title: 'US_SIDEBAR.items.mail_general.string',
          icon: Mail,
        },
        {
          id: 'labels',
          title: 'US_SIDEBAR.items.mail_labels.string',
          icon: Tag,
        },
        {
          id: 'external-accounts',
          title: 'US_SIDEBAR.items.external_accounts.string',
          icon: AtSign,
        },
        ...when(mailFilteringEnabled, {
          id: 'filters',
          title: 'US_SIDEBAR.items.filters.string',
          icon: Filter,
        }),
        ...when(vacationEnabled, {
          id: 'vacation',
          title: 'US_SIDEBAR.items.vacation.string',
          icon: vacationIcon(),
        }),
        ...when(forwardEnabled, {
          id: 'forward',
          title: 'US_SIDEBAR.items.forward.string',
          icon: Forward,
        }),
        ...when(notifyEnabled, {
          id: 'notifications',
          title: 'US_SIDEBAR.items.notifications.string',
          icon: Bell,
        }),
        ...when(smimeEnabled || pgpEnabled, {
          id: 'keys',
          title: 'US_SIDEBAR.items.mail_keys.string',
          icon: KeyRound,
        }),
      ]),
      group('calendars', 'US_SIDEBAR.groups.calendar.string', CalendarDays, [
        {
          id: 'general',
          title: 'US_SIDEBAR.items.calendar_general.string',
          icon: Calendar,
        },
        {
          id: 'labels',
          title: 'US_SIDEBAR.items.calendar_labels.string',
          icon: Tag,
        },
      ]),
      group('contacts', 'US_SIDEBAR.groups.contacts.string', BookUser, [
        {
          id: 'address-books',
          title: 'US_SIDEBAR.items.address_books.string',
          icon: Contact,
        },
      ]),
    ],
    [
      forwardEnabled,
      vacationEnabled,
      mailFilteringEnabled,
      notifyEnabled,
      passwordChangeEnabled,
      mfaAvailable,
      smimeEnabled,
      pgpEnabled,
    ]
  )
}
