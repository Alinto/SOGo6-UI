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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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

type AddMode = 'generate' | 'import_pgp' | 'import_smime'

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
  return { error, setError, submit }
}

interface AddOwnKeyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  accountId: string
  addresses: string
  /** Protocols the account can still receive (one protocol per account) */
  smime: boolean
  pgp: boolean
}

function AddOwnKeyDialogContent({
  accountId,
  addresses,
  smime,
  pgp,
  onClose,
}: Omit<AddOwnKeyDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const t = useTranslations('MAIL_CRYPTO')
  const modes: AddMode[] = [
    ...(pgp ? (['generate', 'import_pgp'] as const) : []),
    ...(smime ? (['import_smime'] as const) : []),
  ]
  const [mode, setMode] = useState<AddMode>(modes[0])
  const { error, setError, submit } = useSubmit(onClose)
  const [addPgp, { isLoading: isAddingPgp }] = useAddPgpKeyMutation()
  const [importSmime, { isLoading: isImportingSmime }] = useImportSmimeKeyMutation()
  const busy = isAddingPgp || isImportingSmime

  const [armored, setArmored] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [p12File, setP12File] = useState<File | null>(null)
  const [p12Password, setP12Password] = useState('')

  const loadArmoredFile = async (file: File | undefined) => {
    if (file) setArmored(await file.text())
  }

  const canSubmit =
    mode === 'generate' ||
    (mode === 'import_pgp' && armored.trim() !== '') ||
    (mode === 'import_smime' && p12File !== null)

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!canSubmit || busy) return
    if (mode === 'generate') {
      void submit(
        () => addPgp({ accountId, generate: true }).unwrap(),
        t('key_generated.string')
      )
    } else if (mode === 'import_pgp') {
      void submit(
        () => addPgp({ accountId, armored, passphrase }).unwrap(),
        t('key_imported.string')
      )
    } else if (p12File) {
      void submit(
        () => importSmime({ accountId, file: p12File, password: p12Password }).unwrap(),
        t('key_imported.string')
      )
    }
  }

  const modeLabel: Record<AddMode, string> = {
    generate: t('mode_generate.string'),
    import_pgp: t('mode_import_pgp.string'),
    import_smime: t('mode_import_smime.string'),
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{t('add_key_title.string')}</DialogTitle>
        <DialogDescription>{addresses}</DialogDescription>
      </DialogHeader>
      {pgp && smime && (
        <p className="text-muted-foreground text-xs">
          {t('account_protocol_choose.string')}
        </p>
      )}

      <Tabs
        value={mode}
        onValueChange={(value) => {
          setMode(value as AddMode)
          setError(null)
        }}
      >
        {modes.length > 1 && (
          <TabsList className="w-full">
            {modes.map((m) => (
              <TabsTrigger key={m} value={m} className="flex-1">
                {modeLabel[m]}
              </TabsTrigger>
            ))}
          </TabsList>
        )}

        <TabsContent value="generate" className="space-y-2 pt-2">
          <p className="text-muted-foreground text-sm">{t('generate_help.string')}</p>
        </TabsContent>

        <TabsContent value="import_pgp" className="space-y-3 pt-2">
          <p className="text-muted-foreground text-sm">{t('import_pgp_help.string')}</p>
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
            <p className="text-muted-foreground text-xs">{t('passphrase_help.string')}</p>
          </div>
        </TabsContent>

        <TabsContent value="import_smime" className="space-y-3 pt-2">
          <p className="text-muted-foreground text-sm">{t('import_smime_help.string')}</p>
          <div className="space-y-1.5">
            <Label htmlFor="smime-file">{t('import_smime.string')}</Label>
            <Input
              id="smime-file"
              type="file"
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
            <p className="text-muted-foreground text-xs">{t('password_help.string')}</p>
          </div>
        </TabsContent>
      </Tabs>

      <ErrorLine error={error} />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('cancel.string')}
        </Button>
        <Button type="submit" disabled={!canSubmit || busy}>
          {mode === 'generate' ? t('generate.string') : t('import.string')}
        </Button>
      </DialogFooter>
    </form>
  )
}

/** Add one of my keys: generate or import an OpenPGP key, or import a S/MIME certificate. */
export const AddOwnKeyDialog = memo(function AddOwnKeyDialog({
  open,
  onOpenChange,
  ...props
}: AddOwnKeyDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {/* Mounted only while open: the form starts empty each time */}
        {open && <AddOwnKeyDialogContent {...props} onClose={() => onOpenChange(false)} />}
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
        <p className="text-muted-foreground text-xs">{t('contact_email_help.string')}</p>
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
        {open && <ImportContactKeyDialogContent onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
})
