'use client'

/**
 * Section of the mail settings for the S/MIME certificates and OpenPGP keys:
 * one card per mail account for my own keys, then one card for my correspondents' keys.
 * Adding a key happens in a dialog, so each card reads as a list first.
 */

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useProfile } from '@/features/user-profile'
import type { Mailbox } from '@/features/user-profile/profile-types'
import SettingsBlock from '@/features/user-settings/components/settings-block'
import { ChevronDown, Plus, Upload } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useState } from 'react'
import { toast } from 'sonner'
import {
  apiErrorMessage,
  useDeleteContactMailKeyMutation,
  useDeleteOwnMailKeyMutation,
  useGetContactMailKeysQuery,
  useGetOwnMailKeysQuery,
  useLazyDownloadPublicMailKeyQuery,
} from '../crypto-api'
import {
  keysProtocols,
  PROTOCOL_LABEL,
  type MailCryptoProtocol,
  type MailKey,
} from '../crypto-types'
import { AddOwnKeyDialog, ImportContactKeyDialog } from './mail-key-dialogs'
import MailKeysTable from './mail-keys-table'

function useDeleteWithToast() {
  const t = useTranslations('MAIL_CRYPTO')
  return async (action: () => Promise<unknown>) => {
    try {
      await action()
      toast.success(t('key_deleted.string'))
    } catch (error) {
      toast.error(apiErrorMessage(error))
    }
  }
}

export function AccountKeysCard({
  mailbox,
  smimeEnabled,
  pgpEnabled,
}: {
  mailbox: Mailbox
  smimeEnabled: boolean
  pgpEnabled: boolean
}) {
  const t = useTranslations('MAIL_CRYPTO')
  const accountId = mailbox.id
  const { data } = useGetOwnMailKeysQuery(accountId)
  const ownKeys = data?.data ?? []
  const [deleteKey] = useDeleteOwnMailKeyMutation()
  const [downloadPublic] = useLazyDownloadPublicMailKeyQuery()
  const runDelete = useDeleteWithToast()
  const [adding, setAdding] = useState(false)
  const [addProtocol, setAddProtocol] = useState<MailCryptoProtocol>('pgp')
  const openAdd = (protocol: MailCryptoProtocol) => {
    setAddProtocol(protocol)
    setAdding(true)
  }

  // One protocol per account: once a key exists, only its protocol can be added
  const used = keysProtocols(ownKeys)
  const canAdd = (protocol: MailKey['protocol']) =>
    used.length === 0 || (used.length === 1 && used[0] === protocol)
  const addable: MailCryptoProtocol[] = [
    ...(pgpEnabled && canAdd('pgp') ? (['pgp'] as const) : []),
    ...(smimeEnabled && canAdd('smime') ? (['smime'] as const) : []),
  ]

  const title =
    accountId === '0'
      ? t('main_account.string')
      : `${t('account.string')} ${mailbox.name ?? accountId}`
  const addresses = mailbox.identities
    .map((identity) => identity.mail)
    .join(', ')

  const handleDownload = async (key: MailKey) => {
    const result = await downloadPublic({ accountId, hash: key.hash })
    if (!result.data) {
      toast.error(apiErrorMessage(result.error))
      return
    }
    const url = URL.createObjectURL(result.data)
    const link = document.createElement('a')
    link.href = url
    link.download = `${key.email}.${key.protocol === 'smime' ? 'pem' : 'asc'}`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="min-w-0 space-y-1.5">
          <CardTitle className="flex flex-wrap items-center gap-2">
            {title}
            {used.map((protocol) => (
              <Badge key={protocol} variant="outline">
                {PROTOCOL_LABEL[protocol]}
              </Badge>
            ))}
          </CardTitle>
          <CardDescription className="break-all">{addresses}</CardDescription>
        </div>
        {addable.length === 1 && (
          // Only one protocol possible: no choice, the button says which
          <Button
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={() => openAdd(addable[0])}
          >
            <Plus className="mr-2 h-4 w-4" />
            {addable[0] === 'pgp' ? t('add_pgp.string') : t('add_smime.string')}
          </Button>
        )}
        {addable.length > 1 && (
          // Account without key: one button, the menu picks the protocol
          // Not modal: the menu closes before the dialog opens (no stuck pointer-events)
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="shrink-0">
                <Plus className="mr-2 h-4 w-4" />
                {t('add_key.string')}
                <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              {addable.map((protocol) => (
                <DropdownMenuItem
                  key={protocol}
                  className="flex-col items-start gap-0.5"
                  onSelect={() => openAdd(protocol)}
                >
                  <span className="font-medium">
                    {protocol === 'pgp'
                      ? t('add_key_pgp.string')
                      : t('add_key_smime.string')}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {protocol === 'pgp'
                      ? t('add_key_pgp_help.string')
                      : t('add_key_smime_help.string')}
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        <MailKeysTable
          keys={ownKeys}
          emptyText={t('no_own_keys.string')}
          deleteDescription={t('confirm_delete_own.string')}
          onDownload={(key) => void handleDownload(key)}
          onDelete={(key) =>
            void runDelete(() =>
              deleteKey({ accountId, hash: key.hash }).unwrap()
            )
          }
        />
        {used.length === 0 && addable.length > 1 && (
          <p className="text-muted-foreground text-xs">
            {t('account_protocol_choose.string')}
          </p>
        )}
        {used.length === 1 && (
          <p className="text-muted-foreground text-xs">
            {t('account_protocol_used.string', {
              protocol: PROTOCOL_LABEL[used[0]],
            })}
          </p>
        )}
        {used.length > 1 && (
          <p role="alert" className="text-destructive text-sm">
            {t('account_protocol_mixed.string')}
          </p>
        )}
      </CardContent>
      <AddOwnKeyDialog
        open={adding}
        onOpenChange={setAdding}
        accountId={accountId}
        addresses={addresses}
        protocol={addProtocol}
        firstKey={used.length === 0}
      />
    </Card>
  )
}

function ContactKeysCard() {
  const t = useTranslations('MAIL_CRYPTO')
  const { data } = useGetContactMailKeysQuery()
  const [deleteKey] = useDeleteContactMailKeyMutation()
  const runDelete = useDeleteWithToast()
  const [importing, setImporting] = useState(false)

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle>{t('contact_keys.string')}</CardTitle>
          <CardDescription>{t('contact_keys_help.string')}</CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() => setImporting(true)}
        >
          <Upload className="mr-2 h-4 w-4" />
          {t('import_contact_button.string')}
        </Button>
      </CardHeader>
      <CardContent>
        <MailKeysTable
          keys={data?.data ?? []}
          emptyText={t('no_contact_keys.string')}
          deleteDescription={t('confirm_delete_contact.string')}
          onDelete={(key) => void runDelete(() => deleteKey(key.hash).unwrap())}
        />
      </CardContent>
      <ImportContactKeyDialog open={importing} onOpenChange={setImporting} />
    </Card>
  )
}

function MailKeysSettings() {
  const t = useTranslations('MAIL_CRYPTO')
  const { allMailboxes, smimeEnabled, pgpEnabled } = useProfile()

  return (
    <SettingsBlock description={t('page_help.string')}>
      {!smimeEnabled && (
        <p className="text-muted-foreground text-sm">
          {t('disabled_smime.string')}
        </p>
      )}
      {!pgpEnabled && (
        <p className="text-muted-foreground text-sm">
          {t('disabled_pgp.string')}
        </p>
      )}

      <section className="space-y-3">
        <div>
          <h3 className="font-semibold">{t('my_keys.string')}</h3>
          <p className="text-muted-foreground text-sm">
            {t('my_keys_help.string')}
          </p>
        </div>
        {allMailboxes.map((mailbox) => (
          <AccountKeysCard
            key={mailbox.id}
            mailbox={mailbox}
            smimeEnabled={smimeEnabled}
            pgpEnabled={pgpEnabled}
          />
        ))}
      </section>

      <ContactKeysCard />
    </SettingsBlock>
  )
}

export default memo(MailKeysSettings)
