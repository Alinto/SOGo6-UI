'use client'

import { Check, ChevronsUpDown, Eraser, Plus, Users } from 'lucide-react'
import * as React from 'react'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { DelegateDialog } from '@/features/mails/components/sidebars/delegate-dialog'
import { PurgeFolderDialog } from '@/features/mails/components/sidebars/purge-folder-dialog'
import { useGetFoldersQuery } from '@/features/mails/store/mails-api'
import { findInbox } from '@/features/mails/utils/find-inbox'
import { useProfile } from '@/features/user-profile'
import { AddExternalAccountDialog } from '@/features/user-settings/mail/external-accounts/components/add-external-account-dialog'
import { useRouter } from '@/lib/i18n/navigation'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'

/** First letter of an address, shown in the mailbox badge. */
function initialOf(email: string): string {
  return (email.trim()[0] ?? '?').toUpperCase()
}

const BADGE_TONES = {
  // On the sidebar background (the trigger).
  sidebar: 'bg-sidebar-foreground/15 text-sidebar-foreground',
  // In the menu (popover background): the current mailbox stands out.
  current: 'bg-primary text-primary-foreground',
  other: 'bg-muted text-foreground border',
} as const

function MailboxBadge({
  email,
  tone,
}: {
  email: string
  tone: keyof typeof BADGE_TONES
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold',
        BADGE_TONES[tone]
      )}
    >
      {initialOf(email)}
    </span>
  )
}

/** Actions on the current mailbox: the icon sits in the badge column. */
const MAILBOX_ACTION_CLASS = 'gap-3 rounded-lg px-2 py-1.5'
const MAILBOX_ACTION_ICON_CLASS =
  'text-muted-foreground flex size-8 shrink-0 items-center justify-center'

/** INBOX unread count of a mailbox. Only mounted while the menu is open, so
 *  the folders of the other mailboxes are fetched on demand. */
function MailboxUnseenCount({ accountId }: { accountId: string }) {
  const t = useTranslations('MAILS_COMMONS')
  const { data } = useGetFoldersQuery({ accountId })
  const count = findInbox(data)?.unseen_count ?? 0
  if (count <= 0) return null
  return (
    <>
      <span
        aria-hidden
        data-testid="mailbox-unseen-count"
        className="bg-primary/10 text-primary shrink-0 rounded-full px-1.5 py-0.5 text-xs leading-none font-semibold tabular-nums"
      >
        {count > 99 ? '99+' : count}
      </span>
      <span className="sr-only">
        {t('account_switcher.unread.string', { count })}
      </span>
    </>
  )
}

/**
 * Mailbox menu, pinned at the bottom of the mail sidebar: the current
 * mailbox, and a menu (opening upwards) to switch to another one, act on the
 * whole current mailbox (delegation on the primary mailbox, purge when the
 * domain allows it) or add an external account. Hidden when it would be
 * empty: the user's identity is already in the app header.
 */
export function AccountSwitcher() {
  const t = useTranslations('MAILS_COMMONS')
  const { push } = useRouter()
  const { account } = useParams()
  const {
    allMailboxes,
    defaultIdentity,
    canAddExternalAccount,
    mailPurgeAllow,
    isLoading,
    user,
  } = useProfile()
  const [addAccountOpen, setAddAccountOpen] = React.useState(false)
  const [delegateOpen, setDelegateOpen] = React.useState(false)
  const [purgeOpen, setPurgeOpen] = React.useState(false)

  // Index courant depuis l'URL (/u/0/INBOX → 0)
  const currentIndex = account ? Number(account) : 0

  // Email d'affichage d'une mailbox
  const getAccountEmail = (mailboxId: string): string => {
    const mailbox = allMailboxes.find((m) => m.id === mailboxId)
    if (!mailbox) return ''
    if (mailboxId === '0') {
      return defaultIdentity?.mail || mailbox.identities?.[0]?.mail || ''
    }
    return mailbox.name || mailbox.identities?.[0]?.mail || ''
  }

  const selectedMailbox = allMailboxes[currentIndex] ?? allMailboxes[0]
  const selectedEmail = selectedMailbox
    ? getAccountEmail(selectedMailbox.id)
    : user?.email || user?.cn || ''

  // Delegation only exists for the user's own mailbox.
  const canDelegate = currentIndex === 0
  const hasMailboxActions = canDelegate || mailPurgeAllow
  const hasMenu =
    allMailboxes.length > 1 || hasMailboxActions || canAddExternalAccount
  if (isLoading || !hasMenu) return null

  const switchLabel = t('account_switcher.switch.string')

  return (
    <div
      data-testid="mailbox-switcher"
      className="border-sidebar-foreground/15 mt-auto shrink-0 border-t p-2"
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t('account_switcher.trigger.string', {
              email: selectedEmail,
            })}
            title={selectedEmail}
            className={cn(
              'text-sidebar-foreground flex w-full cursor-pointer items-center gap-2 rounded-lg p-1.5 text-left text-sm outline-none',
              'hover:bg-sidebar-foreground/10 focus-visible:ring-sidebar-foreground focus-visible:ring-2',
              'data-[state=open]:bg-sidebar-foreground/10'
            )}
          >
            <MailboxBadge email={selectedEmail} tone="sidebar" />
            <span className="min-w-0 flex-1 truncate">{selectedEmail}</span>
            <ChevronsUpDown
              aria-hidden
              className="size-4 shrink-0 opacity-70"
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="top"
          align="start"
          sideOffset={6}
          className="w-72 max-w-[calc(100vw-1rem)] rounded-xl p-1.5 shadow-lg"
        >
          <DropdownMenuLabel className="text-muted-foreground px-2 pt-1 pb-1.5 text-xs font-medium">
            {switchLabel}
          </DropdownMenuLabel>
          {allMailboxes.map((mailbox, index) => {
            const email = getAccountEmail(mailbox.id)
            const isCurrent = index === currentIndex
            return (
              <DropdownMenuItem
                key={mailbox.id}
                aria-current={isCurrent ? 'true' : undefined}
                title={email}
                onClick={() => push(`/u/${index}/INBOX`)}
                className={cn(
                  'gap-3 rounded-lg px-2 py-2',
                  isCurrent && 'bg-accent/60'
                )}
              >
                <MailboxBadge
                  email={email}
                  tone={isCurrent ? 'current' : 'other'}
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{email}</span>
                  <span className="text-muted-foreground truncate text-xs">
                    {mailbox.id === '0'
                      ? t('account_switcher.primary.string')
                      : t('account_switcher.external.string')}
                  </span>
                </span>
                <MailboxUnseenCount accountId={String(index)} />
                {isCurrent && (
                  <Check aria-hidden className="text-primary size-4" />
                )}
              </DropdownMenuItem>
            )
          })}

          {hasMailboxActions && (
            <>
              <DropdownMenuSeparator className="my-1.5" />
              {canDelegate && (
                <DropdownMenuItem
                  className={MAILBOX_ACTION_CLASS}
                  onClick={() => setDelegateOpen(true)}
                >
                  <span aria-hidden className={MAILBOX_ACTION_ICON_CLASS}>
                    <Users className="size-4" />
                  </span>
                  <span>{t('account_switcher.delegate.string')}</span>
                </DropdownMenuItem>
              )}
              {mailPurgeAllow && (
                <DropdownMenuItem
                  className={MAILBOX_ACTION_CLASS}
                  onClick={() => setPurgeOpen(true)}
                >
                  <span aria-hidden className={MAILBOX_ACTION_ICON_CLASS}>
                    <Eraser className="size-4" />
                  </span>
                  <span>{t('account_switcher.purge.string')}</span>
                </DropdownMenuItem>
              )}
            </>
          )}

          {canAddExternalAccount && (
            <>
              <DropdownMenuSeparator className="my-1.5" />
              <DropdownMenuItem
                className="text-muted-foreground focus:text-accent-foreground gap-3 rounded-lg px-2 py-2"
                onClick={() => setAddAccountOpen(true)}
              >
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-dashed"
                >
                  <Plus className="size-4" />
                </span>
                <span className="font-medium">
                  {t('account_switcher.add_account.string')}
                </span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AddExternalAccountDialog
        open={addAccountOpen}
        onOpenChange={setAddAccountOpen}
      />
      {canDelegate && (
        <DelegateDialog open={delegateOpen} onOpenChange={setDelegateOpen} />
      )}
      {purgeOpen && (
        <PurgeFolderDialog
          open={purgeOpen}
          onOpenChange={setPurgeOpen}
          accountId={String(currentIndex)}
          folderName={selectedEmail}
          hasSubfolders={false}
        />
      )}
    </div>
  )
}
