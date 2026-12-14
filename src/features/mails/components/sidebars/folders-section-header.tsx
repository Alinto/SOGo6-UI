'use client'

import { CreateFolderDialog } from '@/features/mails/components/sidebars/create-folder-dialog'
import { FolderPlus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { memo, useState } from 'react'
import SidebarSectionHeader, {
  SECTION_ACTION_CLASS,
} from './sidebar-section-header'

export const FOLDERS_SECTION_TITLE_ID = 'sidebar-folders-title'

/**
 * Title of the folder list, with the button creating a top-level folder.
 * Actions on the whole mailbox (delegation, purge) are in the mailbox menu
 * at the bottom of the sidebar (AccountSwitcher).
 */
function FoldersSectionHeader() {
  const t = useTranslations('MAILS_COMMONS')
  const { account } = useParams()
  const accountId = String(account ?? '0')
  const [createFolderOpen, setCreateFolderOpen] = useState(false)

  const newFolderLabel = t('account_switcher.new_folder.string')

  return (
    <>
      <SidebarSectionHeader
        id={FOLDERS_SECTION_TITLE_ID}
        title={t('folders.section.title.string')}
        actions={
          <button
            type="button"
            aria-label={newFolderLabel}
            title={newFolderLabel}
            className={SECTION_ACTION_CLASS}
            onClick={() => setCreateFolderOpen(true)}
          >
            <FolderPlus aria-hidden />
          </button>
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
    </>
  )
}

export default memo(FoldersSectionHeader)
