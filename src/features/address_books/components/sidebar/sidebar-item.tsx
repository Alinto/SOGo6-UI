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
import {
  Download,
  Link2,
  LogOut,
  MoreVertical,
  Pencil,
  Share2,
  Smartphone,
  Trash2,
  Upload,
  type LucideIcon,
} from 'lucide-react'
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
      <LogOut className="mr-2 h-4 w-4" aria-hidden />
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

  const menuItem = (
    action: string,
    Icon: LucideIcon,
    label: string,
    destructive = false
  ) => (
    <DialogTrigger asChild key={action}>
      <DropdownMenuItem
        onClick={() => setType(action)}
        className={cn(destructive && 'text-destructive focus:text-destructive')}
      >
        <Icon className="mr-2 h-4 w-4" aria-hidden />
        <span>{label}</span>
      </DropdownMenuItem>
    </DialogTrigger>
  )

  // Empty groups are dropped, so separators never pile up.
  const menuGroups = [
    [
      editAction && menuItem('edit', Pencil, formT('edit.default.string')),
      canShareAddressBook &&
        menuItem('sharing', Share2, t('options.sharing.string')),
      linkAction && menuItem('link', Link2, t('options.link.title.string')),
    ],
    [
      importAction &&
        canImport &&
        menuItem('import', Upload, t('options.import.string')),
      exportAction &&
        canExport &&
        menuItem('export', Download, t('options.export.string')),
      downloadAction &&
        menuItem('download', Smartphone, t('options.ios_download.string')),
    ],
    [
      isShared && (
        <UnsubscribeItem key="unsubscribe" bookKey={id} isActive={isActive} />
      ),
      !isDefault &&
        !isShared &&
        menuItem('delete', Trash2, formT('delete.default.string'), true),
    ],
  ]
    .map((group) => group.filter(Boolean))
    .filter((group) => group.length > 0)

  return (
    <SidebarMenuItem data-focus-item={id}>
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
              <SidebarMenuAction
                className="h-7 cursor-pointer"
                aria-label={t('options.menu.string', { name: displayName })}
              >
                <MoreVertical aria-hidden />
              </SidebarMenuAction>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side={isMobile ? 'bottom' : 'right'}
              align={isMobile ? 'center' : 'start'}
              className="min-w-[12rem]"
            >
              {menuGroups.map((group, groupIndex) => (
                <React.Fragment key={groupIndex}>
                  {groupIndex > 0 && <DropdownMenuSeparator />}
                  {group}
                </React.Fragment>
              ))}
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
