'use client'

/**
 * Minimal display of the `crypto` block of a mail detail (OP#3230).
 * A signed mail shows "Message is signed", expandable to the signer certificate.
 * Functional only: the final design comes later.
 */

import { cn } from '@/lib/utils'
import {
  BadgeAlert,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Lock,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useState } from 'react'
import { PROTOCOL_LABEL, type MailCryptoInfo } from '../crypto-types'
import MailSignerDetails from './mail-signer-details'

interface MailCryptoBannerProps {
  crypto?: MailCryptoInfo | null
  /** Identify the mail, to fetch its signer when the signature is expanded */
  accountId?: string
  folder?: string
  mailId?: string
}

function MailCryptoBanner({
  crypto,
  accountId,
  folder,
  mailId,
}: MailCryptoBannerProps) {
  const t = useTranslations('MAIL_CRYPTO')
  const [showSigner, setShowSigner] = useState(false)
  if (!crypto) return null

  const protocol = crypto.protocol ? PROTOCOL_LABEL[crypto.protocol] : '?'
  const signature = crypto.signature
  const signatureOk = signature?.status === 'valid'
  // Expandable only when the signer certificate / key is known
  const canShowSigner = Boolean(
    signature?.signer?.fingerprint && accountId && folder && mailId
  )

  return (
    <div
      className="shrink-0 rounded border text-sm"
      data-testid="mail-crypto-banner"
    >
      {crypto.encrypted &&
        (crypto.decrypted ? (
          <p className="flex flex-wrap items-center gap-2 px-3 py-2">
            <Lock size={16} />
            {t('detail_encrypted.string', { protocol })}
            <span className="text-muted-foreground">
              {t('detail_remote_content.string')}
            </span>
          </p>
        ) : (
          <p className="text-destructive flex items-center gap-2 px-3 py-2">
            <Lock size={16} />
            {t('detail_decrypt_failed.string', {
              reason: crypto.decrypt_error ?? '?',
            })}
          </p>
        ))}
      {crypto.signed && signature && (
        <div className={cn(crypto.encrypted && 'border-t')}>
          <button
            type="button"
            className="hover:bg-muted/50 flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left disabled:cursor-default disabled:hover:bg-transparent"
            disabled={!canShowSigner}
            aria-expanded={canShowSigner ? showSigner : undefined}
            aria-label={canShowSigner ? t('signer_show.string') : undefined}
            onClick={() => setShowSigner((shown) => !shown)}
          >
            {signatureOk ? (
              <BadgeCheck size={20} className="fill-green-600 text-white" />
            ) : (
              <BadgeAlert size={20} className="text-destructive" />
            )}
            <span className={cn('flex-1', !signatureOk && 'text-destructive')}>
              {signatureOk
                ? t('detail_signed_ok.string')
                : t('detail_signed.string', {
                    protocol,
                    status: t(`status_${signature.status}.string`),
                  })}
            </span>
            {canShowSigner &&
              (showSigner ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              ))}
          </button>
          {signature.reason && (
            <p className="text-muted-foreground px-3 pb-2 text-xs">
              {t('detail_reason.string', { reason: signature.reason })}
            </p>
          )}
          {showSigner && canShowSigner && (
            // The mail view only scrolls the body: cap the details so they
            // never take the whole height away from it
            <div className="scrollbar-thin-gray max-h-[40vh] overflow-y-auto border-t">
              <MailSignerDetails
                accountId={accountId!}
                folder={folder!}
                mailId={mailId!}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default memo(MailCryptoBanner)
