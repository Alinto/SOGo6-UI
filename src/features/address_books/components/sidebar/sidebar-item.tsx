import { AppIcon, type AppIconName } from '@/components/ui/app-icon'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import WorkInProgress from '@/components/work-in-progress'
import { useProfile } from '@/features/user-profile'
import { useIsMobile } from '@/hooks/use-mobile'
import { useRouter } from '@/lib/i18n/navigation'
import { cn } from '@/lib/utils'
import { MoreVertical } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import React from 'react'
import { ALL_CONTACTS_BOOK_ID } from '../../address-books-constants'
import { useUpdateSharedAddressBookSubscriptionMutation } from '../../store/address-books-api'
import { routeParam } from '../../utils/route-param'
import DeleteAction from './actions/delete'
import ExportDialog from './actions/export-dialog'
import ImportDialog from './actions/import-dialog'
import LinkAction from './actions/link'
import ShareAddressBookAction from './actions/share'
import EditForm from './forms/edit'

interface SidebarItemProps {
  name: string
  id: string
  isDefault?: boolean
  /** Shared by another user: offers Unsubscribe instead of Delete. */
  isShared?: boolean
  disableActions?: boolean
  editAction?: boolean
  importAction?: boolean
  sharingAction?: boolean
  linkAction?: boolean
  exportAction?: boolean
  downloadAction?: boolean
  writable?: boolean
  canImport?: boolean
  canExport?: boolean
  owner?: string
  icon?: AppIconName
  onClick: () => void
}

const UnsubscribeItem = ({
  bookKey,
  isActive,
}: {
  bookKey: string
  /** The book is the one currently shown: leave its route once unsubscribed. */
  isActive: boolean
}) => {
  const t = useTranslations('ADDRESS_BOOKS_SIDEBAR')
  const { push } = useRouter()
  const [updateSubscription, { isLoading }] =
    useUpdateSharedAddressBookSubscriptionMutation()

  return (
    <DropdownMenuItem
      disabled={isLoading}
      onClick={(e) => {
        e.stopPropagation()
        // Errors are notified by RTK Query onQueryStarted.
        updateSubscription({ key: bookKey, subscribe: false })
          .unwrap()
          .then(() => {
            if (isActive) push(`/address_books/${ALL_CONTACTS_BOOK_ID}`)
          })
          .catch(() => undefined)
      }}
    >
      <span>{t('options.unsubscribe.string')}</span>
    </DropdownMenuItem>
  )
}

const SidebarItem: React.FC<SidebarItemProps> = ({
  name,
  icon,
  disableActions,
  isDefault,
  isShared = false,
  id,
  editAction = true,
  importAction = true,
  sharingAction = true,
  linkAction = true,
  exportAction = true,
  downloadAction = true,
  writable = true,
  canImport = writable,
  canExport = writable,
  owner,
}) => {
  const [type, setType] = React.useState('')
  const t = useTranslations('ADDRESS_BOOKS_SIDEBAR')
  const formT = useTranslations('FORM_COMMONS')
  const { push } = useRouter()
  const params = useParams()
  const { folderSharingDisabled } = useProfile()
  const activeBookId = routeParam(params?.book_id) ?? null
  const isActive = activeBookId === id
  const isMobile = useIsMobile()
  const canShareAddressBook =
    sharingAction && writable && !folderSharingDisabled.includes('contact')
  const displayName = owner ? `${name} - ${owner}` : name

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className={cn(
          'align-middle group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:rounded-none',
          owner ? 'h-auto min-h-10 py-1' : 'h-10'
        )}
        isActive={isActive}
        onClick={() => push(`/address_books/${id}`)}
        tooltip={displayName}
      >
        {icon && <AppIcon name={icon} />}
        <span className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
          <span className="truncate" title={name}>
            {name}
          </span>
          {owner && (
            <span
              className="truncate text-xs leading-tight opacity-85"
              title={owner}
            >
              {owner}
            </span>
          )}
        </span>
      </SidebarMenuButton>
      {!disableActions && (
        <Dialog
          open={type !== ''}
          onOpenChange={(open) => !open && setType('')}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuAction className="h-7 cursor-pointer">
                <MoreVertical />
              </SidebarMenuAction>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side={isMobile ? 'bottom' : 'right'}
              align={isMobile ? 'center' : 'start'}
            >
              {editAction && (
                <DialogTrigger asChild>
                  <DropdownMenuItem onClick={() => setType('edit')}>
                    <span>{formT('edit.default.string')}</span>
                  </DropdownMenuItem>
                </DialogTrigger>
              )}

              {isShared && <UnsubscribeItem bookKey={id} isActive={isActive} />}

              {!isDefault && !isShared && (
                <DialogTrigger asChild>
                  <DropdownMenuItem onClick={() => setType('delete')}>
                    <span>{formT('delete.default.string')}</span>
                  </DropdownMenuItem>
                </DialogTrigger>
              )}
              <DropdownMenuSeparator />
              {linkAction && (
                <DialogTrigger asChild>
                  <DropdownMenuItem onClick={() => setType('link')}>
                    <span>{t('options.link.title.string')}</span>
                  </DropdownMenuItem>
                </DialogTrigger>
              )}
              <DropdownMenuSeparator />
              {canShareAddressBook && (
                <DialogTrigger asChild>
                  <DropdownMenuItem onClick={() => setType('sharing')}>
                    <span>{t('options.sharing.string')}</span>
                  </DropdownMenuItem>
                </DialogTrigger>
              )}
              <DropdownMenuSeparator />
              {importAction && canImport && (
                <DialogTrigger asChild>
                  <DropdownMenuItem onClick={() => setType('import')}>
                    <span>{t('options.import.string')}</span>
                  </DropdownMenuItem>
                </DialogTrigger>
              )}
              {exportAction && canExport && (
                <DialogTrigger asChild>
                  <DropdownMenuItem onClick={() => setType('export')}>
                    <span>{t('options.export.string')}</span>
                  </DropdownMenuItem>
                </DialogTrigger>
              )}
              {downloadAction && (
                <DialogTrigger asChild>
                  <DropdownMenuItem onClick={() => setType('download')}>
                    <span>{t('options.ios_download.string')}</span>
                  </DropdownMenuItem>
                </DialogTrigger>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <DialogContent>
            {type === 'edit' && (
              <EditForm id={id} name={name} onSuccess={() => setType('')} />
            )}
            {type === 'delete' && <DeleteAction id={id} name={name} />}
            {type === 'link' && <LinkAction id={id} name={name} />}
            {type === 'sharing' && (
              <ShareAddressBookAction
                id={id}
                name={name}
                onClose={() => setType('')}
              />
            )}
            {type === 'import' && (
              <ImportDialog
                bookId={id}
                bookName={name}
                onSuccess={() => setType('')}
              />
            )}
            {type === 'export' && (
              <ExportDialog
                bookId={id}
                bookName={name}
                onSuccess={() => setType('')}
              />
            )}
            {type === 'download' && (
              <WorkInProgress title={t('options.ios_download.string')} />
            )}
          </DialogContent>
        </Dialog>
      )}
    </SidebarMenuItem>
  )
}

export default SidebarItem
