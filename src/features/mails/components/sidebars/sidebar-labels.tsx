'use client'

import LabelsToggleItem from '@/components/labels/labels-toggle-item'
import { useCollapsedLabels } from '@/components/labels/use-collapsed-labels'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { useMailTagDisplayName } from '@/features/mails/hooks/use-mail-tag-display-name'
import { settingsSectionHref } from '@/features/user-settings/settings-groups'
import { useGetUserPreferencesQuery } from '@/features/user-settings/store/user-preferences-api'
import { Link, useRouter } from '@/lib/i18n/navigation'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { Settings2, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { memo, useMemo } from 'react'
import type { MailSearchParams } from '../../mails-types'
import { clearMailSearch } from '../../store/mail-search-slice'
import { folderPathFromParams } from '../../utils/folder-path-from-params'
import {
  ADVANCED_SEARCH_ROUTE_SEGMENT,
  buildAdvancedSearchPath,
} from '../../utils/mail-search-form'
import { tagColor } from '../../utils/searchable-mail-tags'
import SidebarSectionHeader, {
  SECTION_ACTION_CLASS,
} from './sidebar-section-header'

/**
 * The search the sidebar labels open: the mails having at least one of the
 * labels (OR, as the calendar label filter), in every folder.
 */
export function labelSearchParams(names: string[]): MailSearchParams {
  // labels_operator, not operator: criteria added later in the search bar
  // (is:unread...) still narrow the result instead of widening it.
  return names.length > 1
    ? { labels: names, labels_operator: 'OR' }
    : { labels: names }
}

/**
 * The labels checked in the sidebar: those of `search` when it is a search of
 * labels only, any of them matching (as `labelSearchParams` builds), none
 * otherwise.
 */
export function labelSearchLabels(
  search: MailSearchParams | null | undefined
): string[] {
  if (!search?.labels?.length) return []
  const { labels, labels_operator, operator, ...rest } = search
  const otherCriteria = Object.values(rest).some(
    (value) =>
      value !== undefined &&
      value !== false &&
      !(Array.isArray(value) && value.length === 0) &&
      !(Array.isArray(value) && value.length === 1 && value[0] === 'all')
  )
  if (otherCriteria) return []
  // Several labels are only the sidebar search when any of them matches
  // (labels alone: a global OR means the same).
  const anyLabel = (labels_operator ?? operator) === 'OR'
  if (labels.length > 1 && !anyLabel) return []
  return labels
}

/** `labels` with `name` added, or removed when it is in (without case). */
function toggleLabel(labels: string[], name: string): string[] {
  const folded = name.toLowerCase()
  return labels.some((label) => label.toLowerCase() === folded)
    ? labels.filter((label) => label.toLowerCase() !== folded)
    : [...labels, name]
}

/**
 * The user's mail labels (categories), under the folders. Checking labels
 * opens the search of the mails having at least one of them, in every folder
 * of the account (advanced search route, so the result can be reloaded and
 * shared like any search). Unchecking the last one, or clearing, goes back to
 * the inbox, like clearing the search bar. A long list is folded.
 */
function SidebarLabels() {
  const t = useTranslations('MAILS_COMMONS')
  const tagDisplayName = useMailTagDisplayName()
  const dispatch = useAppDispatch()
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

  const checked = labelSearchLabels(activeSearch)
  const checkedFolded = new Set(checked.map((label) => label.toLowerCase()))
  const isChecked = (category: { name: string }) =>
    checkedFolded.has(category.name.toLowerCase())
  const { visibleLabels, hiddenCount, isExpanded, canFold, toggleExpanded } =
    useCollapsedLabels(categories, isChecked)

  if (categories.length === 0) return null

  const showLabels = (labels: string[]) => {
    if (labels.length > 0) {
      push(buildAdvancedSearchPath(accountId, labelSearchParams(labels)))
      return
    }
    dispatch(clearMailSearch())
    push(`/u/${accountId}/INBOX`)
  }

  const manageLabel = t('folders.labels.manage.string')
  const clearLabel = t('folders.labels.clear.string')

  return (
    <section aria-labelledby="sidebar-labels-title" className="mt-4">
      <SidebarSectionHeader
        id="sidebar-labels-title"
        title={t('folders.labels.title.string')}
        actions={
          checked.length > 0 ? (
            <button
              type="button"
              aria-label={clearLabel}
              title={clearLabel}
              className={SECTION_ACTION_CLASS}
              onClick={() => showLabels([])}
            >
              <X aria-hidden />
            </button>
          ) : (
            <Link
              href={settingsSectionHref('mail', 'labels')}
              aria-label={manageLabel}
              title={manageLabel}
              className={SECTION_ACTION_CLASS}
            >
              <Settings2 aria-hidden />
            </Link>
          )
        }
      />
      <SidebarMenu>
        {visibleLabels.map((category) => {
          const displayName = tagDisplayName(category)
          const isActive = isChecked(category)
          return (
            <SidebarMenuItem key={category.name}>
              <SidebarMenuButton
                className="h-9"
                isActive={isActive}
                aria-pressed={isActive}
                title={displayName}
                onClick={() => showLabels(toggleLabel(checked, category.name))}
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
        {canFold && (
          <LabelsToggleItem
            className="h-9"
            isExpanded={isExpanded}
            hiddenCount={hiddenCount}
            onToggle={toggleExpanded}
          />
        )}
      </SidebarMenu>
    </section>
  )
}

export default memo(SidebarLabels)
