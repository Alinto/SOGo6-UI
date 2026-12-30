'use client'

/**
 * "Add this key" on an OpenPGP public key attached to a mail.
 *
 * SOGo never trusts an attached key by itself (anyone can attach a key with any
 * address): the user sees its fingerprint and addresses first, checks them with
 * the owner, then adds it as a correspondent key (a manual import). The PGP
 * signatures of that sender then show as valid.
 */

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { TooltipWrapper } from '@/components/ui/tooltip'
import { useProfile } from '@/features/user-profile'
import { useAppSelector } from '@/lib/redux/hooks'
import { KeyRound, Loader2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useState } from 'react'
import { toast } from 'sonner'
import {
  apiErrorMessage,
  useImportContactMailKeyMutation,
  usePreviewContactMailKeyMutation,
} from '../crypto-api'
import type { MailKeyPreview } from '../crypto-types'

interface AddAttachedKeyButtonProps {
  /** Download URL of the attachment */
  url: string
  /** Attachment file name */
  name: string
}

/** Groups of 4 characters, as OpenPGP tools show a fingerprint. */
function formatFingerprint(fingerprint: string) {
  return (
    fingerprint
      .toUpperCase()
      .match(/.{1,4}/g)
      ?.join(' ') ?? fingerprint
  )
}

function AddAttachedKeyButton({ url, name }: AddAttachedKeyButtonProps) {
  const t = useTranslations('MAIL_CRYPTO')
  const { pgpEnabled } = useProfile()
  const token = useAppSelector((state) => state.auth.token)
  const [preview, { isLoading: isReading }] = usePreviewContactMailKeyMutation()
  const [importKey, { isLoading: isAdding }] = useImportContactMailKeyMutation()
  const [file, setFile] = useState<File | null>(null)
  const [key, setKey] = useState<MailKeyPreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  if (!pgpEnabled) return null

  const read = async () => {
    setError(null)
    setKey(null)
    setOpen(true)
    try {
      const response = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      })
      if (!response.ok) throw new Error(`${response.status}`)
      const attached = new File([await response.blob()], name)
      setFile(attached)
      const result = await preview({ file: attached }).unwrap()
      setKey(result.data ?? null)
    } catch (e) {
      setError(apiErrorMessage(e))
    }
  }

  const add = async () => {
    if (!file || !key) return
    try {
      await importKey({ file, email: key.email }).unwrap()
      toast.success(t('key_imported.string'))
      setOpen(false)
    } catch (e) {
      setError(apiErrorMessage(e))
    }
  }

  return (
    <>
      <TooltipWrapper content={t('attached_key_add.string')} side="top">
        <button
          type="button"
          onClick={() => void read()}
          className="hover:bg-card hover:text-primary inline-flex shrink-0 items-center justify-center rounded p-1"
          aria-label={t('attached_key_add_named.string', { name })}
          data-testid="attached-key-add"
        >
          <KeyRound size={16} aria-hidden />
        </button>
      </TooltipWrapper>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('attached_key_title.string')}</DialogTitle>
            <DialogDescription>
              {t('attached_key_help.string')}
            </DialogDescription>
          </DialogHeader>
          {isReading && (
            <Loader2 className="mx-auto h-5 w-5 animate-spin" aria-hidden />
          )}
          {key && (
            <dl
              className="space-y-2 text-sm"
              data-testid="attached-key-preview"
            >
              <div>
                <dt className="text-muted-foreground">
                  {t('fingerprint.string')}
                </dt>
                <dd className="font-mono break-all">
                  {formatFingerprint(key.fingerprint)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">
                  {t('attached_key_addresses.string')}
                </dt>
                <dd>{key.emails.join(', ')}</dd>
              </div>
              {key.already_known && (
                <p className="text-muted-foreground">
                  {t('attached_key_known.string')}
                </p>
              )}
            </dl>
          )}
          {error && (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              {t('cancel.string')}
            </Button>
            {key && !key.already_known && (
              <Button
                type="button"
                onClick={() => void add()}
                disabled={isAdding}
              >
                {t('attached_key_confirm.string')}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default memo(AddAttachedKeyButton)
