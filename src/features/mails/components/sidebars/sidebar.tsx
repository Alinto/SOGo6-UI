'use client'

import IconRail from '@/components/sidebar/icon-rail'
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible'
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import OutboxSidebarItem from '@/features/offline/components/outbox-sidebar-item'
import { useMailCache } from '@/features/offline/hooks/use-mail-cache'
import { useOfflineFolders } from '@/features/offline/hooks/use-offline-folders'
import { useOfflineNav } from '@/features/offline/offline-nav-context'
import { useIsIconRail } from '@/hooks/use-is-icon-rail'
import { useListFocus } from '@/hooks/use-list-focus'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { ImapFolder } from '../../mails-types'
import { useGetFoldersQuery } from '../../store/mails-api'
import { flattenSpecialFolders } from '../../utils/flatten-special-folders'
import {
  folderPathFromParams,
  getFolderLabel,
} from '../../utils/folder-path-from-params'
import {
  canOpenFolder,
  getPermissionsForFolder,
} from '../../utils/folder-permissions'
import { isVirtualFolder } from '../../utils/folder-type-helpers'
import {
  insertOutboxInFolderList,
  isOutboxListSentinel,
} from '../../utils/insert-outbox-in-folder-list'
import { iconSelectorByType } from '../utils'
import { AccountSwitcher } from './account-switcher'
import ComposeOpener from './compose-opener'
import FolderDroppable from './folder-droppable'
import FoldersSectionHeader, {
  FOLDERS_SECTION_TITLE_ID,
} from './folders-section-header'
import { MailboxQuota } from './mailbox-quota'
import SidebarItem from './sidebar-item'
import SidebarLabels from './sidebar-labels'
import SidebarSkeleton from './skeleton'

/** Display name, active path and navigation shared by every folder entry. */
function useFolderNavigation(folder: ImapFolder) {
  const { account, folder: urlFolderParam } = useParams()
  const t = useTranslations('MAILS_COMMONS')
  const { openFolder, folderPathOverride } = useOfflineNav()

  const accountId = String(account ?? '0')
  const urlFolder = folderPathFromParams(
    urlFolderParam as string | string[] | undefined
  )
  const activeFolder = folderPathOverride ?? urlFolder
  // A folder the user can see (`l`) but not read (`r`) is listed, but can't be opened.
  const isOpenable = canOpenFolder(folder)

  const displayName = getFolderLabel(folder, t)

  const navigateToFolder = () => {
    if (!isOpenable) return
    void openFolder(accountId, folder.path, displayName)
  }

  return { accountId, activeFolder, displayName, isOpenable, navigateToFolder }
}

interface FolderEntryProps {
  folder: ImapFolder
  accountId: string
  displayName: string
  isActive: boolean
  handleClick: () => void
  hasSubfolders?: boolean
  isOpen?: boolean
  onToggleExpand?: () => void
  onDwellExpand?: () => void
}

function FolderEntry({
  folder,
  accountId,
  displayName,
  isActive,
  handleClick,
  hasSubfolders = false,
  isOpen,
  onToggleExpand,
  onDwellExpand,
}: FolderEntryProps) {
  const isVirtual = isVirtualFolder(folder)
  const permissions = getPermissionsForFolder(folder)

  return (
    <FolderDroppable
      folderPath={folder.path}
      folderType={folder.type}
      folderName={displayName}
      selectable={folder.selectable}
      isVirtual={isVirtual}
      hasSubfolders={hasSubfolders}
      canInsert={permissions.canInsert}
      onDwellExpand={onDwellExpand}
    >
      <SidebarItem
        icon={iconSelectorByType(folder.type)}
        isDefault={folder.default}
        isOpen={isOpen}
        name={displayName}
        isActive={isActive}
        handleClick={handleClick}
        onExpandClick={
          onToggleExpand
            ? (e) => {
                e.stopPropagation()
                onToggleExpand()
              }
            : undefined
        }
        onToggleExpand={onToggleExpand}
        folderPath={folder.path}
        folderName={folder.name}
        accountId={accountId}
        hasSubfolders={hasSubfolders}
        selectable={folder.selectable}
        isVirtual={isVirtual}
        unseenCount={folder.unseen_count}
        folderType={folder.type}
        folderDelimiter={folder.delimiter}
        folderRights={folder.rights}
        subfolders={folder.subfolders ?? folder.children}
      />
    </FolderDroppable>
  )
}

interface FolderItemProps {
  folder: ImapFolder
}

/** Icon-rail entry: one special folder, never expandable. */
function FlatFolderItem({ folder }: FolderItemProps) {
  const { accountId, activeFolder, displayName, navigateToFolder } =
    useFolderNavigation(folder)

  return (
    <SidebarMenuItem>
      <FolderEntry
        folder={folder}
        accountId={accountId}
        displayName={displayName}
        isActive={activeFolder === folder.path}
        handleClick={navigateToFolder}
      />
    </SidebarMenuItem>
  )
}

function RecursiveFolderItem({ folder }: FolderItemProps) {
  const { accountId, activeFolder, displayName, isOpenable, navigateToFolder } =
    useFolderNavigation(folder)

  const hasSubfolders =
    Array.isArray(folder.subfolders) && folder.subfolders.length > 0

  const descendantActive =
    hasSubfolders && activeFolder.startsWith(folder.path + folder.delimiter)

  const [open, setOpen] = useState(false)
  const effectiveOpen = descendantActive || open
  const expandFolder = useCallback(() => setOpen(true), [])

  const toggleExpand = () => {
    setOpen((prev) => !prev)
  }

  const handleClick = () => {
    if (!isOpenable) {
      if (hasSubfolders) toggleExpand()
      return
    }
    if (hasSubfolders) {
      toggleExpand()
      navigateToFolder()
      return
    }
    navigateToFolder()
  }

  const sidebarItem = (
    <FolderEntry
      folder={folder}
      accountId={accountId}
      displayName={displayName}
      isActive={activeFolder === folder.path}
      handleClick={handleClick}
      hasSubfolders={hasSubfolders}
      isOpen={hasSubfolders ? effectiveOpen : undefined}
      onToggleExpand={hasSubfolders ? toggleExpand : undefined}
      onDwellExpand={hasSubfolders ? expandFolder : undefined}
    />
  )

  if (!hasSubfolders) {
    return (
      <SidebarMenuItem data-focus-item={folder.path}>
        {sidebarItem}
      </SidebarMenuItem>
    )
  }

  return (
    <Collapsible open={effectiveOpen} onOpenChange={setOpen}>
      <SidebarMenuItem data-focus-item={folder.path}>
        {sidebarItem}
        <CollapsibleContent className="w-full">
          <SidebarMenuSub className="mr-0 pr-0">
            {folder.subfolders?.map((sub) => (
              <SidebarMenuSubItem key={sub.path}>
                <RecursiveFolderItem folder={sub} />
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

export function MailSidebar() {
  const { account } = useParams()
  const accountId = String(account ?? '0')
  const { data, isFetching } = useGetFoldersQuery({
    accountId,
  })
  const { cacheFolders } = useMailCache()
  const foldersRef = useListFocus<HTMLUListElement>()
  const t = useTranslations('MAILS_COMMONS')
  // Icon rail (desktop, collapsed): only special folders, all on one level.
  const isIconRail = useIsIconRail()
  // On desktop the quota is in the app header (compact).
  const { isMobile } = useSidebar()

  useEffect(() => {
    if (data) void cacheFolders(accountId, data)
  }, [accountId, cacheFolders, data])

  // Offline cold start: the folders query has no data — show the cached tree
  const offlineFolders = useOfflineFolders(accountId, !!data)
  const folders = data ?? offlineFolders ?? undefined

  if (isFetching && !folders) return <SidebarSkeleton />

  return (
    <>
      <SidebarGroup className="sticky top-0 z-10 ml-0 px-2 pt-2 pb-1 group-data-[collapsible=icon]:p-0">
        <SidebarMenu>
          <SidebarMenuItem>
            <ComposeOpener />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
      {isMobile && (
        <SidebarGroup className="py-0">
          <MailboxQuota />
        </SidebarGroup>
      )}
      {isIconRail ? (
        <IconRail
          sections={[
            flattenSpecialFolders(folders ?? []).map((folder) => (
              <FlatFolderItem key={folder.path} folder={folder} />
            )),
          ]}
          moreLabel={(count) => t('folders.rail_more.string', { count })}
        />
      ) : (
        <SidebarGroup className="scrollbar-thin-gray min-h-0 flex-1 overflow-y-auto pt-1 [scrollbar-gutter:auto]! group-data-[collapsible=icon]:p-0">
          <section aria-labelledby={FOLDERS_SECTION_TITLE_ID}>
            <FoldersSectionHeader />
            <SidebarMenu ref={foldersRef}>
              {insertOutboxInFolderList(folders ?? []).map((node) =>
                isOutboxListSentinel(node) ? (
                  <OutboxSidebarItem key="outbox" />
                ) : (
                  <RecursiveFolderItem key={node.path} folder={node} />
                )
              )}
            </SidebarMenu>
          </section>
          <SidebarLabels />
        </SidebarGroup>
      )}
      <AccountSwitcher />
    </>
  )
}

export default MailSidebar
