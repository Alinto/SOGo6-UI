'use client'

/**
 * Settings screen of the S/MIME certificates and OpenPGP keys (OP#3230):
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
import { useProfile } from '@/features/user-profile'
import type { Mailbox } from '@/features/user-profile/profile-types'
import { Plus, Upload } from 'lucide-react'
import { useTranslations } from 'next-intl'
import React, { memo, useState } from 'react'
import { toast } from 'sonner'
import {
  apiErrorMessage,
  useDeleteContactMailKeyMutation,
  useDeleteOwnMailKeyMutation,
  useGetContactMailKeysQuery,
  useGetOwnMailKeysQuery,
  useLazyDownloadPublicMailKeyQuery,
} from '../crypto-api'
import { keysProtocols, PROTOCOL_LABEL, type MailKey } from '../crypto-types'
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

function AccountKeysCard({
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

  // One protocol per account: once a key exists, only its protocol can be added
  const used = keysProtocols(ownKeys)
  const canAdd = (protocol: MailKey['protocol']) =>
    used.length === 0 || (used.length === 1 && used[0] === protocol)
  const addSmime = smimeEnabled && canAdd('smime')
  const addPgp = pgpEnabled && canAdd('pgp')

  const title =
    accountId === '0'
      ? t('main_account.string')
      : `${t('account.string')} ${mailbox.name ?? accountId}`
  const addresses = mailbox.identities.map((identity) => identity.mail).join(', ')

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
        {(addSmime || addPgp) && (
          <Button
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={() => setAdding(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            {t('add_key.string')}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        <MailKeysTable
          keys={ownKeys}
          emptyText={t('no_own_keys.string')}
          deleteDescription={t('confirm_delete_own.string')}
          onDownload={(key) => void handleDownload(key)}
          onDelete={(key) => void runDelete(() => deleteKey({ accountId, hash: key.hash }).unwrap())}
        />
        {used.length === 1 && (
          <p className="text-muted-foreground text-xs">
            {t('account_protocol_used.string', { protocol: PROTOCOL_LABEL[used[0]] })}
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
        smime={addSmime}
        pgp={addPgp}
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
    <div className="h-full overflow-y-auto p-4">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">{t('page_title.string')}</h2>
          <p className="text-muted-foreground text-sm">{t('page_help.string')}</p>
          {!smimeEnabled && (
            <p className="text-muted-foreground text-sm">{t('disabled_smime.string')}</p>
          )}
          {!pgpEnabled && (
            <p className="text-muted-foreground text-sm">{t('disabled_pgp.string')}</p>
          )}
        </div>

        <section className="space-y-3">
          <div>
            <h3 className="font-semibold">{t('my_keys.string')}</h3>
            <p className="text-muted-foreground text-sm">{t('my_keys_help.string')}</p>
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
      </div>
    </div>
  )
}

export default memo(MailKeysSettings)
