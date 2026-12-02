'use client'

/**
 * Minimal compose controls for the mail signature / encryption (OP#3230).
 * Functional only: the final design comes later.
 */

import { useProfile } from '@/features/user-profile'
import { useAppDispatch } from '@/lib/redux/hooks'
import { useTranslations } from 'next-intl'
import { memo } from 'react'
import { setDraftCrypto } from '../../store/mail-compose-slice'
import { useLookupMailKeysQuery } from '../crypto-api'
import type { MailCryptoOptions, MailCryptoProtocol } from '../crypto-types'

interface ComposeCryptoOptionsProps {
  draftId: string
  crypto: MailCryptoOptions | null
  /** To + Cc addresses */
  recipients: string[]
  hasBcc: boolean
}

function ComposeCryptoOptions({
  draftId,
  crypto,
  recipients,
  hasBcc,
}: ComposeCryptoOptionsProps) {
  const t = useTranslations('MAIL_CRYPTO')
  const dispatch = useAppDispatch()
  const { smimeEnabled, pgpEnabled } = useProfile()

  const protocols: MailCryptoProtocol[] = [
    ...(smimeEnabled ? (['smime'] as const) : []),
    ...(pgpEnabled ? (['pgp'] as const) : []),
  ]
  const current: MailCryptoOptions = crypto ?? {
    protocol: protocols[0] ?? 'smime',
    sign: false,
    encrypt: false,
  }

  const { data: lookup } = useLookupMailKeysQuery(
    { protocol: current.protocol, emails: recipients },
    { skip: !current.encrypt || recipients.length === 0 }
  )
  const missing = Object.entries(lookup?.data ?? {})
    .filter(([, hasKey]) => !hasKey)
    .map(([email]) => email)

  if (protocols.length === 0) return null

  const update = (patch: Partial<MailCryptoOptions>) =>
    dispatch(
      setDraftCrypto({ draftId, crypto: patch, defaultProtocol: current.protocol })
    )

  return (
    <div
      className="flex flex-wrap items-center gap-3 border-t px-3 py-1 text-sm"
      data-testid="compose-crypto-options"
    >
      <select
        aria-label="protocol"
        className="rounded border px-1"
        value={current.protocol}
        onChange={(e) => update({ protocol: e.target.value as MailCryptoProtocol })}
      >
        {protocols.map((protocol) => (
          <option key={protocol} value={protocol}>
            {protocol === 'smime' ? 'S/MIME' : 'OpenPGP'}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-1">
        <input
          type="checkbox"
          aria-label={t('compose_sign.string')}
          checked={current.sign}
          onChange={(e) => update({ sign: e.target.checked })}
        />
        {t('compose_sign.string')}
      </label>
      <label className="flex items-center gap-1">
        <input
          type="checkbox"
          aria-label={t('compose_encrypt.string')}
          checked={current.encrypt}
          onChange={(e) => update({ encrypt: e.target.checked })}
        />
        {t('compose_encrypt.string')}
      </label>
      {current.encrypt && hasBcc && (
        <span className="text-destructive">{t('compose_bcc_refused.string')}</span>
      )}
      {current.encrypt && lookup && (
        <span className={missing.length ? 'text-destructive' : 'text-green-600'}>
          {missing.length
            ? t('compose_missing_keys.string', { emails: missing.join(', ') })
            : t('compose_all_keys.string')}
        </span>
      )}
    </div>
  )
}

export default memo(ComposeCryptoOptions)
