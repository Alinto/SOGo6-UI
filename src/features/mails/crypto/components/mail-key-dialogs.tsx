'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useTranslations } from 'next-intl'
import React, { memo, useState } from 'react'
import { toast } from 'sonner'
import {
  apiErrorMessage,
  useAddPgpKeyMutation,
  useImportContactMailKeyMutation,
  useImportSmimeKeyMutation,
} from '../crypto-api'
import { PROTOCOL_LABEL, type MailCryptoProtocol } from '../crypto-types'

/** File picker that reads as clickable: a button-like "Choose file" and the pointer cursor */
const FILE_INPUT_CLASS =
  'hover:bg-muted/50 file:bg-primary file:text-primary-foreground file:hover:bg-primary/90 h-auto cursor-pointer py-1.5 file:mr-4 file:cursor-pointer file:rounded-md file:border-0 file:px-3 file:py-1 file:text-sm file:font-medium'

function ErrorLine({ error }: { error: string | null }) {
  if (!error) return null
  return (
    <p role="alert" className="text-destructive text-sm">
      {error}
    </p>
  )
}

/** Runs an API call; on success shows a toast and closes, else keeps the error. */
function useSubmit(onDone: () => void) {
  const [error, setError] = useState<string | null>(null)
  const submit = async (action: () => Promise<unknown>, success: string) => {
    setError(null)
    try {
      await action()
      toast.success(success)
      onDone()
    } catch (e) {
      setError(apiErrorMessage(e))
    }
  }
  return { error, submit }
}

interface AddOwnKeyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  accountId: string
  addresses: string
  /** One protocol per account: the dialog imports a key of this protocol only */
  protocol: MailCryptoProtocol
  /** The account has no key yet: this one sets its protocol */
  firstKey: boolean
}

function AddOwnKeyDialogContent({
  accountId,
  addresses,
  protocol,
  firstKey,
  onClose,
}: Omit<AddOwnKeyDialogProps, 'open' | 'onOpenChange'> & {
  onClose: () => void
}) {
  const t = useTranslations('MAIL_CRYPTO')
  const { error, submit } = useSubmit(onClose)
  const [addPgp, { isLoading: isAddingPgp }] = useAddPgpKeyMutation()
  const [importSmime, { isLoading: isImportingSmime }] =
    useImportSmimeKeyMutation()
  const busy = isAddingPgp || isImportingSmime

  const [armored, setArmored] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [p12File, setP12File] = useState<File | null>(null)
  const [p12Password, setP12Password] = useState('')

  const loadArmoredFile = async (file: File | undefined) => {
    if (file) setArmored(await file.text())
  }

  const canSubmit =
    protocol === 'pgp' ? armored.trim() !== '' : p12File !== null

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!canSubmit || busy) return
    if (protocol === 'pgp') {
      void submit(
        () => addPgp({ accountId, armored, passphrase }).unwrap(),
        t('key_imported.string')
      )
    } else if (p12File) {
      void submit(
        () =>
          importSmime({
            accountId,
            file: p12File,
            password: p12Password,
          }).unwrap(),
        t('key_imported.string')
      )
    }
  }

  const other: MailCryptoProtocol = protocol === 'pgp' ? 'smime' : 'pgp'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>
          {protocol === 'pgp'
            ? t('add_pgp_title.string')
            : t('add_smime_title.string')}
        </DialogTitle>
        <DialogDescription className="break-all">{addresses}</DialogDescription>
      </DialogHeader>

      {protocol === 'pgp' ? (
        <div className="space-y-3">
          <p className="text-muted-foreground text-sm">
            {t('import_pgp_help.string')}
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="pgp-armored">{t('import_pgp.string')}</Label>
            <Textarea
              id="pgp-armored"
              className="h-32 font-mono text-xs"
              value={armored}
              onChange={(e) => setArmored(e.target.value)}
              placeholder="-----BEGIN PGP PRIVATE KEY BLOCK-----"
            />
            <Input
              type="file"
              className={FILE_INPUT_CLASS}
              accept=".asc,.txt,.key"
              aria-label={t('load_from_file.string')}
              onChange={(e) => void loadArmoredFile(e.target.files?.[0])}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pgp-passphrase">{t('passphrase.string')}</Label>
            <Input
              id="pgp-passphrase"
              type="password"
              autoComplete="off"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
            />
            <p className="text-muted-foreground text-xs">
              {t('passphrase_help.string')}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-muted-foreground text-sm">
            {t('import_smime_help.string')}
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="smime-file">{t('import_smime.string')}</Label>
            <Input
              id="smime-file"
              type="file"
              className={FILE_INPUT_CLASS}
              accept=".p12,.pfx"
              onChange={(e) => setP12File(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="smime-password">{t('password.string')}</Label>
            <Input
              id="smime-password"
              type="password"
              autoComplete="off"
              value={p12Password}
              onChange={(e) => setP12Password(e.target.value)}
            />
            <p className="text-muted-foreground text-xs">
              {t('password_help.string')}
            </p>
          </div>
        </div>
      )}

      {firstKey && (
        <p className="bg-muted text-muted-foreground rounded-md p-3 text-xs">
          {t('account_protocol_first.string', {
            protocol: PROTOCOL_LABEL[protocol],
            other: PROTOCOL_LABEL[other],
          })}
        </p>
      )}

      <ErrorLine error={error} />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('cancel.string')}
        </Button>
        <Button type="submit" disabled={!canSubmit || busy}>
          {t('import.string')}
        </Button>
      </DialogFooter>
    </form>
  )
}

/** Import one of my keys: an OpenPGP secret key or a S/MIME certificate, one protocol per dialog. */
export const AddOwnKeyDialog = memo(function AddOwnKeyDialog({
  open,
  onOpenChange,
  ...props
}: AddOwnKeyDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {/* Mounted only while open: the form starts empty each time */}
        {open && (
          <AddOwnKeyDialogContent
            {...props}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
})

function ImportContactKeyDialogContent({ onClose }: { onClose: () => void }) {
  const t = useTranslations('MAIL_CRYPTO')
  const [importKey, { isLoading }] = useImportContactMailKeyMutation()
  const { error, submit } = useSubmit(onClose)
  const [file, setFile] = useState<File | null>(null)
  const [email, setEmail] = useState('')

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!file || isLoading) return
    void submit(
      () => importKey({ file, email: email.trim() || undefined }).unwrap(),
      t('key_imported.string')
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{t('import_contact_title.string')}</DialogTitle>
        <DialogDescription>{t('import_contact_help.string')}</DialogDescription>
      </DialogHeader>
      <div className="space-y-1.5">
        <Label htmlFor="contact-key-file">{t('import_contact.string')}</Label>
        <Input
          id="contact-key-file"
          type="file"
          className={FILE_INPUT_CLASS}
          accept=".cer,.crt,.pem,.der,.asc"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="contact-key-email">{t('contact_email.string')}</Label>
        <Input
          id="contact-key-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <p className="text-muted-foreground text-xs">
          {t('contact_email_help.string')}
        </p>
      </div>
      <ErrorLine error={error} />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('cancel.string')}
        </Button>
        <Button type="submit" disabled={!file || isLoading}>
          {t('import.string')}
        </Button>
      </DialogFooter>
    </form>
  )
}

/** Import the certificate or public key of a correspondent. */
export const ImportContactKeyDialog = memo(function ImportContactKeyDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {open && (
          <ImportContactKeyDialogContent onClose={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  )
})
