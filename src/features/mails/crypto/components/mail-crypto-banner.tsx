'use client'

/**
 * Minimal display of the `crypto` block of a mail detail (OP#3230).
 * Functional only: the final design comes later.
 */

import { Lock, PenLine } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { memo } from 'react'
import type { MailCryptoInfo } from '../crypto-types'

const PROTOCOL_LABEL = { smime: 'S/MIME', pgp: 'OpenPGP' } as const

function MailCryptoBanner({ crypto }: { crypto?: MailCryptoInfo | null }) {
  const t = useTranslations('MAIL_CRYPTO')
  if (!crypto) return null

  const protocol = crypto.protocol ? PROTOCOL_LABEL[crypto.protocol] : '?'
  const signature = crypto.signature
  const signatureOk = signature?.status === 'valid'

  return (
    <div
      className="shrink-0 space-y-1 rounded border px-3 py-2 text-sm"
      data-testid="mail-crypto-banner"
    >
      {crypto.encrypted &&
        (crypto.decrypted ? (
          <p className="flex flex-wrap items-center gap-1">
            <Lock size={14} />
            {t('detail_encrypted.string', { protocol })}
            <span className="text-muted-foreground">
              {t('detail_remote_content.string')}
            </span>
          </p>
        ) : (
          <p className="text-destructive flex items-center gap-1">
            <Lock size={14} />
            {t('detail_decrypt_failed.string', {
              reason: crypto.decrypt_error ?? '?',
            })}
          </p>
        ))}
      {crypto.signed && signature && (
        <>
          <p
            className={cn(
              'flex items-center gap-1',
              signatureOk ? 'text-green-600' : 'text-destructive'
            )}
          >
            <PenLine size={14} />
            {t('detail_signed.string', {
              protocol,
              status: t(`status_${signature.status}.string`),
            })}
          </p>
          {signature.signer?.fingerprint && (
            <p className="text-muted-foreground font-mono text-xs break-all">
              {t('detail_signer.string', {
                name: signature.signer.name ?? '',
                email: signature.signer.email ?? '',
                fingerprint: signature.signer.fingerprint,
              })}
            </p>
          )}
          {signature.reason && (
            <p className="text-muted-foreground text-xs">
              {t('detail_reason.string', { reason: signature.reason })}
            </p>
          )}
        </>
      )}
    </div>
  )
}

export default memo(MailCryptoBanner)
