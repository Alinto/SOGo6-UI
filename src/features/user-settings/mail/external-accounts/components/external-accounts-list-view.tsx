'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import { MailboxSettings } from '@/features/user-settings/mail/external-accounts/store/mailboxes-form-types'
import { Loader2, Mail, Pencil, Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useRef, useState } from 'react'

/** Element to focus when the list is shown again after the form. */
export type ExternalAccountsListFocus =
  | { kind: 'add' }
  | { kind: 'edit'; id: string }

interface ExternalAccountsListViewProps {
  data: MailboxSettings[]
  onEdit: (accountId: string) => void
  onAdd: () => void
  /** Deletes the account; rejects when the server refuses it. */
  deleteMailbox: (args: { id: string }) => Promise<unknown>
  focusOnMount?: ExternalAccountsListFocus
}

function ExternalAccountsListView({
  data,
  deleteMailbox,
  onEdit,
  onAdd,
  focusOnMount,
}: ExternalAccountsListViewProps) {
  const t = useTranslations('US_MAIL_EXTERNAL_ACCOUNTS')
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const editButtonRefs = useRef(new Map<string, HTMLButtonElement>())
  const deletedRef = useRef(false)

  const [accountToDelete, setAccountToDelete] = useState<{
    id: string
    name: string
  } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Back from the form: focus the edited row, or "Add account"
  useEffect(() => {
    if (!focusOnMount) return
    const target =
      focusOnMount.kind === 'edit'
        ? editButtonRefs.current.get(focusOnMount.id)
        : undefined
    ;(target ?? addButtonRef.current)?.focus()
    // Only when the list is shown again, not on every focusOnMount change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleConfirmDelete = async () => {
    if (!accountToDelete) return
    setIsDeleting(true)
    try {
      await deleteMailbox({ id: accountToDelete.id })
      deletedRef.current = true
      setAccountToDelete(null)
    } catch {
      // The error notification is shown by the API layer; keep the dialog.
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <SettingsSection
        title={t('list.title.string')}
        actions={
          <Button
            ref={addButtonRef}
            type="button"
            variant="outline"
            size="sm"
            onClick={onAdd}
          >
            <Plus className="h-4 w-4" />
            {t('list.add_button.string')}
          </Button>
        }
      >
        {data.length === 0 ? (
          <p className="text-muted-foreground px-4 py-8 text-center text-sm sm:px-5">
            {t('list.empty.string')}
          </p>
        ) : (
          <ul className="divide-y">
            {data.map((account) => (
              <li
                key={account.id}
                className="flex items-center gap-3 px-4 py-3 sm:px-5"
              >
                <Mail
                  className="text-muted-foreground h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{account.name}</p>
                  {account.mail_server?.server ? (
                    <p className="text-muted-foreground truncate text-sm">
                      {t('list.server_summary.string', {
                        username: account.mail_server.username ?? '',
                        server: account.mail_server.server,
                      })}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    ref={(el) => {
                      if (el) editButtonRefs.current.set(account.id, el)
                      else editButtonRefs.current.delete(account.id)
                    }}
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground"
                    onClick={() => onEdit(account.id)}
                    aria-label={t('list.edit_button_aria.string', {
                      email: account.name,
                    })}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={() =>
                      setAccountToDelete({
                        id: account.id,
                        name: account.name,
                      })
                    }
                    aria-label={t('list.delete_button_aria.string', {
                      email: account.name,
                    })}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>

      <AlertDialog
        open={!!accountToDelete}
        onOpenChange={(open) =>
          !open && !isDeleting && setAccountToDelete(null)
        }
      >
        {accountToDelete && (
          <AlertDialogContent
            onCloseAutoFocus={(e) => {
              // The deleted row's button is gone: focus "Add account" instead
              if (deletedRef.current) {
                deletedRef.current = false
                e.preventDefault()
                addButtonRef.current?.focus()
              }
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t('list.delete_confirm_title.string', {
                  name: accountToDelete.name,
                })}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t('list.delete_confirm_desc.string', {
                  name: accountToDelete.name,
                })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>
                {t('list.cancel_button.string')}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault()
                  handleConfirmDelete()
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                {t('list.confirm_delete_button.string')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </>
  )
}

export default memo(ExternalAccountsListView)
