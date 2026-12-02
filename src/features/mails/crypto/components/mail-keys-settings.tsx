'use client'

/**
 * Minimal screen to manage the S/MIME certificates and OpenPGP keys (OP#3230).
 * Functional only: the final design comes later.
 */

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useProfile } from '@/features/user-profile'
import type { Mailbox } from '@/features/user-profile/profile-types'
import { useTranslations } from 'next-intl'
import React, { memo, useState } from 'react'
import {
  apiErrorMessage,
  useAddPgpKeyMutation,
  useDeleteContactMailKeyMutation,
  useDeleteOwnMailKeyMutation,
  useGetContactMailKeysQuery,
  useGetOwnMailKeysQuery,
  useImportContactMailKeyMutation,
  useImportSmimeKeyMutation,
  useLazyDownloadPublicMailKeyQuery,
} from '../crypto-api'
import type { MailKey } from '../crypto-types'

type Feedback = { ok: boolean; text: string } | null

function useFeedback() {
  const t = useTranslations('MAIL_CRYPTO')
  const [feedback, setFeedback] = useState<Feedback>(null)
  const run = async (action: () => Promise<unknown>) => {
    setFeedback(null)
    try {
      await action()
      setFeedback({ ok: true, text: t('success.string') })
      return true
    } catch (error) {
      setFeedback({ ok: false, text: apiErrorMessage(error) })
      return false
    }
  }
  return { feedback, run }
}

function FeedbackLine({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null
  return (
    <p
      role="status"
      className={feedback.ok ? 'text-sm text-green-600' : 'text-destructive text-sm'}
    >
      {feedback.text}
    </p>
  )
}

function formatDate(timestamp: number | null, never: string) {
  return timestamp ? new Date(timestamp * 1000).toLocaleDateString() : never
}

function KeysTable({
  keys,
  onDownload,
  onDelete,
}: {
  keys: MailKey[]
  onDownload?: (key: MailKey) => void
  onDelete: (key: MailKey) => void
}) {
  const t = useTranslations('MAIL_CRYPTO')
  if (keys.length === 0) {
    return <p className="text-muted-foreground text-sm">{t('no_keys.string')}</p>
  }
  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b">
          <th className="py-1 pr-2">{t('protocol.string')}</th>
          <th className="py-1 pr-2">{t('email.string')}</th>
          <th className="py-1 pr-2">{t('fingerprint.string')}</th>
          <th className="py-1 pr-2">{t('expires.string')}</th>
          <th className="py-1 pr-2">{t('source.string')}</th>
          <th className="py-1">{t('actions.string')}</th>
        </tr>
      </thead>
      <tbody>
        {keys.map((key) => (
          <tr key={key.hash} className="border-b align-top">
            <td className="py-1 pr-2 uppercase">{key.protocol}</td>
            <td className="py-1 pr-2">{key.emails.join(', ')}</td>
            <td className="py-1 pr-2 font-mono text-xs break-all">
              {key.fingerprint}
            </td>
            <td className="py-1 pr-2">
              {formatDate(key.expires_at, t('never.string'))}
            </td>
            <td className="py-1 pr-2">{key.source}</td>
            <td className="flex flex-wrap gap-1 py-1">
              {onDownload && (
                <Button size="sm" variant="outline" onClick={() => onDownload(key)}>
                  {t('download.string')}
                </Button>
              )}
              <Button size="sm" variant="destructive" onClick={() => onDelete(key)}>
                {t('delete.string')}
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function AccountKeys({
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
  const [importSmime, { isLoading: isImportingSmime }] = useImportSmimeKeyMutation()
  const [addPgp, { isLoading: isAddingPgp }] = useAddPgpKeyMutation()
  const [deleteKey] = useDeleteOwnMailKeyMutation()
  const [downloadPublic] = useLazyDownloadPublicMailKeyQuery()
  const { feedback, run } = useFeedback()

  const [p12File, setP12File] = useState<File | null>(null)
  const [p12Password, setP12Password] = useState('')
  const [armored, setArmored] = useState('')
  const [passphrase, setPassphrase] = useState('')

  const title =
    accountId === '0'
      ? t('main_account.string')
      : `${t('account.string')} ${mailbox.name ?? accountId}`
  const addresses = mailbox.identities.map((identity) => identity.mail).join(', ')

  const handleDownload = async (key: MailKey) => {
    const result = await downloadPublic({ accountId, hash: key.hash })
    if (!result.data) return
    const url = URL.createObjectURL(result.data)
    const link = document.createElement('a')
    link.href = url
    link.download = `${key.email}.${key.protocol === 'smime' ? 'pem' : 'asc'}`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleDelete = (key: MailKey) => {
    if (!window.confirm(t('confirm_delete_own.string'))) return
    void run(() => deleteKey({ accountId, hash: key.hash }).unwrap())
  }

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h3 className="font-semibold">
        {title} <span className="text-muted-foreground text-sm">{addresses}</span>
      </h3>
      <h4 className="text-sm font-medium">{t('my_keys.string')}</h4>
      <KeysTable
        keys={data?.data ?? []}
        onDownload={(key) => void handleDownload(key)}
        onDelete={handleDelete}
      />

      {smimeEnabled && (
        <div className="space-y-2">
          <Label>{t('import_smime.string')}</Label>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="file"
              accept=".p12,.pfx"
              className="max-w-xs"
              aria-label={t('import_smime.string')}
              onChange={(e) => setP12File(e.target.files?.[0] ?? null)}
            />
            <Input
              type="password"
              className="max-w-xs"
              placeholder={t('password.string')}
              aria-label={t('password.string')}
              value={p12Password}
              onChange={(e) => setP12Password(e.target.value)}
            />
            <Button
              size="sm"
              disabled={isImportingSmime}
              onClick={() => {
                if (!p12File) return
                void run(() =>
                  importSmime({ accountId, file: p12File, password: p12Password }).unwrap()
                ).then((ok) => ok && setP12Password(''))
              }}
            >
              {t('import.string')}
            </Button>
          </div>
        </div>
      )}

      {pgpEnabled && (
        <div className="space-y-2">
          <Button
            size="sm"
            variant="outline"
            disabled={isAddingPgp}
            onClick={() => void run(() => addPgp({ accountId, generate: true }).unwrap())}
          >
            {t('generate_pgp.string')}
          </Button>
          <Label className="block">{t('import_pgp.string')}</Label>
          <textarea
            className="h-24 w-full rounded border p-2 font-mono text-xs"
            aria-label={t('import_pgp.string')}
            value={armored}
            onChange={(e) => setArmored(e.target.value)}
            placeholder="-----BEGIN PGP PRIVATE KEY BLOCK-----"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="password"
              className="max-w-xs"
              placeholder={t('passphrase.string')}
              aria-label={t('passphrase.string')}
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
            />
            <Button
              size="sm"
              disabled={isAddingPgp || !armored.trim()}
              onClick={() =>
                void run(() => addPgp({ accountId, armored, passphrase }).unwrap()).then(
                  (ok) => {
                    if (ok) {
                      setArmored('')
                      setPassphrase('')
                    }
                  }
                )
              }
            >
              {t('import.string')}
            </Button>
          </div>
        </div>
      )}
      <FeedbackLine feedback={feedback} />
    </section>
  )
}

function ContactKeys() {
  const t = useTranslations('MAIL_CRYPTO')
  const { data } = useGetContactMailKeysQuery()
  const [importKey, { isLoading }] = useImportContactMailKeyMutation()
  const [deleteKey] = useDeleteContactMailKeyMutation()
  const { feedback, run } = useFeedback()
  const [file, setFile] = useState<File | null>(null)
  const [email, setEmail] = useState('')

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h3 className="font-semibold">{t('contact_keys.string')}</h3>
      <KeysTable
        keys={data?.data ?? []}
        onDelete={(key) => {
          if (!window.confirm(t('confirm_delete_contact.string'))) return
          void run(() => deleteKey(key.hash).unwrap())
        }}
      />
      <Label className="block">{t('import_contact.string')}</Label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="file"
          accept=".cer,.crt,.pem,.der,.asc"
          className="max-w-xs"
          aria-label={t('import_contact.string')}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <Input
          type="email"
          className="max-w-xs"
          placeholder={t('contact_email.string')}
          aria-label={t('contact_email.string')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button
          size="sm"
          disabled={isLoading}
          onClick={() => {
            if (!file) return
            void run(() => importKey({ file, email: email || undefined }).unwrap())
          }}
        >
          {t('import.string')}
        </Button>
      </div>
      <FeedbackLine feedback={feedback} />
    </section>
  )
}

function MailKeysSettings() {
  const t = useTranslations('MAIL_CRYPTO')
  const { allMailboxes, smimeEnabled, pgpEnabled } = useProfile()

  return (
    <div className="h-full space-y-4 overflow-y-auto p-4">
      <h2 className="text-xl font-semibold">{t('page_title.string')}</h2>
      {!smimeEnabled && (
        <p className="text-muted-foreground text-sm">{t('disabled_smime.string')}</p>
      )}
      {!pgpEnabled && (
        <p className="text-muted-foreground text-sm">{t('disabled_pgp.string')}</p>
      )}
      {allMailboxes.map((mailbox) => (
        <AccountKeys
          key={mailbox.id}
          mailbox={mailbox}
          smimeEnabled={smimeEnabled}
          pgpEnabled={pgpEnabled}
        />
      ))}
      <ContactKeys />
    </div>
  )
}

export default memo(MailKeysSettings)
