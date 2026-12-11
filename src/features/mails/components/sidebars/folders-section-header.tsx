'use client'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { CreateFolderDialog } from '@/features/mails/components/sidebars/create-folder-dialog'
import { DelegateDialog } from '@/features/mails/components/sidebars/delegate-dialog'
import { PurgeFolderDialog } from '@/features/mails/components/sidebars/purge-folder-dialog'
import { useProfile } from '@/features/user-profile'
import { Eraser, FolderPlus, MoreHorizontal, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { memo, useState } from 'react'
import SidebarSectionHeader, {
  SECTION_ACTION_CLASS,
} from './sidebar-section-header'

export const FOLDERS_SECTION_TITLE_ID = 'sidebar-folders-title'

/**
 * Title of the folder list, with the mailbox-wide actions: a new top-level
 * folder, and in a menu the delegation (primary mailbox only) and the purge
 * of the whole mailbox (when the domain allows it).
 */
function FoldersSectionHeader() {
  const t = useTranslations('MAILS_COMMONS')
  const { account } = useParams()
  const accountId = String(account ?? '0')
  const { allMailboxes, defaultIdentity, user, mailPurgeAllow } = useProfile()
  const [createFolderOpen, setCreateFolderOpen] = useState(false)
  const [delegateOpen, setDelegateOpen] = useState(false)
  const [purgeOpen, setPurgeOpen] = useState(false)

  const canDelegate = accountId === '0'
  const hasMenu = canDelegate || mailPurgeAllow

  const mailbox = allMailboxes[Number(accountId)] ?? allMailboxes[0]
  const mailboxName =
    (accountId === '0' ? defaultIdentity?.mail : mailbox?.name) ||
    mailbox?.identities?.[0]?.mail ||
    user?.email ||
    ''

  const newFolderLabel = t('account_switcher.new_folder.string')
  const moreLabel = t('folders.section.actions.string')

  return (
    <>
      <SidebarSectionHeader
        id={FOLDERS_SECTION_TITLE_ID}
        title={t('folders.section.title.string')}
        actions={
          <>
            <button
              type="button"
              aria-label={newFolderLabel}
              title={newFolderLabel}
              className={SECTION_ACTION_CLASS}
              onClick={() => setCreateFolderOpen(true)}
            >
              <FolderPlus aria-hidden />
            </button>
            {hasMenu && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={moreLabel}
                    title={moreLabel}
                    className={SECTION_ACTION_CLASS}
                  >
                    <MoreHorizontal aria-hidden />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {canDelegate && (
                    <DropdownMenuItem onClick={() => setDelegateOpen(true)}>
                      <Users className="mr-1.5 h-4 w-4" />
                      <span>{t('account_switcher.delegate.string')}</span>
                    </DropdownMenuItem>
                  )}
                  {mailPurgeAllow && (
                    <DropdownMenuItem onClick={() => setPurgeOpen(true)}>
                      <Eraser className="mr-1.5 h-4 w-4" />
                      <span>{t('account_switcher.purge.string')}</span>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        }
      />

      {createFolderOpen && (
        <CreateFolderDialog
          open={createFolderOpen}
          onOpenChange={setCreateFolderOpen}
          accountId={accountId}
          parentPath=""
        />
      )}
      <DelegateDialog open={delegateOpen} onOpenChange={setDelegateOpen} />
      {purgeOpen && (
        <PurgeFolderDialog
          open={purgeOpen}
          onOpenChange={setPurgeOpen}
          accountId={accountId}
          folderName={mailboxName}
          hasSubfolders={false}
        />
      )}
    </>
  )
}

export default memo(FoldersSectionHeader)
