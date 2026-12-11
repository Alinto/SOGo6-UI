'use client'

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { settingsSectionHref } from '@/features/user-settings/settings-groups'
import { useGetUserPreferencesQuery } from '@/features/user-settings/store/user-preferences-api'
import { Link, useRouter } from '@/lib/i18n/navigation'
import { useAppSelector } from '@/lib/redux/hooks'
import { Settings2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { memo, useMemo } from 'react'
import type { MailSearchParams } from '../../mails-types'
import { folderPathFromParams } from '../../utils/folder-path-from-params'
import {
  ADVANCED_SEARCH_ROUTE_SEGMENT,
  buildAdvancedSearchPath,
} from '../../utils/mail-search-form'
import { tagColor } from '../../utils/searchable-mail-tags'
import SidebarSectionHeader, {
  SECTION_ACTION_CLASS,
} from './sidebar-section-header'

/** The search a label of the sidebar opens: that label, in every folder. */
export function labelSearchParams(name: string): MailSearchParams {
  return { labels: [name] }
}

/** Whether `search` is exactly the search of the label `name` (and nothing
 *  else), so that the label shows as the current place. */
export function isLabelSearch(
  search: MailSearchParams | null | undefined,
  name: string
): boolean {
  if (!search) return false
  const { labels, ...rest } = search
  const otherCriteria = Object.values(rest).some(
    (value) =>
      value !== undefined &&
      value !== false &&
      !(Array.isArray(value) && value.length === 0) &&
      !(Array.isArray(value) && value.length === 1 && value[0] === 'all')
  )
  return (
    !otherCriteria &&
    labels?.length === 1 &&
    labels[0].toLowerCase() === name.toLowerCase()
  )
}

/**
 * The user's mail labels (categories), under the folders. A label opens the
 * search of the mails having it, in every folder of the account (advanced
 * search route, so the result can be reloaded and shared like any search).
 */
function SidebarLabels() {
  const t = useTranslations('MAILS_COMMONS')
  const tCategories = useTranslations('US_MAIL_CATEGORY_LABELS')
  const { push } = useRouter()
  const { account, folder } = useParams()
  const accountId = Array.isArray(account)
    ? (account[0] ?? '0')
    : (account ?? '0')
  const isSearchRoute =
    folderPathFromParams(folder as string | string[] | undefined) ===
    ADVANCED_SEARCH_ROUTE_SEGMENT
  const mailSearch = useAppSelector((state) => state.mailSearch)
  const activeSearch =
    isSearchRoute && mailSearch.isActive && mailSearch.accountId === accountId
      ? mailSearch.params
      : null

  const { data } = useGetUserPreferencesQuery()
  const categories = useMemo(
    () => data?.data.USER_MAIL_CATEGORY_SETTINGS?.SOGO_U_MAIL_CATEGORIES ?? [],
    [data]
  )

  if (categories.length === 0) return null

  const manageLabel = t('folders.labels.manage.string')

  return (
    <section aria-labelledby="sidebar-labels-title" className="mt-4">
      <SidebarSectionHeader
        id="sidebar-labels-title"
        title={t('folders.labels.title.string')}
        actions={
          <Link
            href={settingsSectionHref('mail', 'labels')}
            aria-label={manageLabel}
            title={manageLabel}
            className={SECTION_ACTION_CLASS}
          >
            <Settings2 aria-hidden />
          </Link>
        }
      />
      <SidebarMenu>
        {categories.map((category) => {
          const displayName = category.is_default
            ? tCategories(`labels.${category.name}`)
            : category.name
          const isActive = isLabelSearch(activeSearch, category.name)
          return (
            <SidebarMenuItem key={category.name}>
              <SidebarMenuButton
                className="h-9"
                isActive={isActive}
                aria-current={isActive ? 'page' : undefined}
                title={displayName}
                onClick={() =>
                  push(
                    buildAdvancedSearchPath(
                      accountId,
                      labelSearchParams(category.name)
                    )
                  )
                }
              >
                <span
                  aria-hidden
                  data-testid="sidebar-label-dot"
                  className="ml-1 size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: tagColor(category) }}
                />
                <span className="ml-1 truncate">{displayName}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </section>
  )
}

export default memo(SidebarLabels)
