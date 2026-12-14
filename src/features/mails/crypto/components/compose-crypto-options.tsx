'use client'

/**
 * Minimal compose controls for the mail signature / encryption (OP#3230).
 * Functional only: the final design comes later.
 *
 * An account uses one protocol (S/MIME or OpenPGP), set by its keys in
 * Settings > Signature and encryption: no choice here.
 */

import { useProfile } from '@/features/user-profile'
import { useAppDispatch } from '@/lib/redux/hooks'
import { useTranslations } from 'next-intl'
import { memo, useEffect } from 'react'
import { setDraftCrypto } from '../../store/mail-compose-slice'
import { useGetOwnMailKeysQuery, useLookupMailKeysQuery } from '../crypto-api'
import {
  keysProtocols,
  PROTOCOL_LABEL,
  type MailCryptoOptions,
} from '../crypto-types'

interface ComposeCryptoOptionsProps {
  draftId: string
  /** Mail account the draft is sent from */
  accountId: string
  crypto: MailCryptoOptions | null
  /** To + Cc addresses */
  recipients: string[]
  hasBcc: boolean
}

function ComposeCryptoOptions({
  draftId,
  accountId,
  crypto,
  recipients,
  hasBcc,
}: ComposeCryptoOptionsProps) {
  const t = useTranslations('MAIL_CRYPTO')
  const dispatch = useAppDispatch()
  const { smimeEnabled, pgpEnabled } = useProfile()
  const anyEnabled = smimeEnabled || pgpEnabled

  const { data: keys } = useGetOwnMailKeysQuery(accountId, {
    skip: !anyEnabled,
  })
  const used = keysProtocols(keys?.data ?? [])
  const enabled = { smime: smimeEnabled, pgp: pgpEnabled }
  // The protocol of the account, if it has keys of one protocol only, enabled for the domain
  const protocol = used.length === 1 && enabled[used[0]] ? used[0] : null

  const sign = Boolean(protocol && crypto?.sign)
  const encrypt = Boolean(protocol && crypto?.encrypt)

  // Keep the draft in line with the account (sender changed, keys changed)
  useEffect(() => {
    if (!crypto || !keys) return
    if (!protocol && (crypto.sign || crypto.encrypt)) {
      dispatch(
        setDraftCrypto({ draftId, crypto: { sign: false, encrypt: false } })
      )
    } else if (protocol && crypto.protocol !== protocol) {
      dispatch(setDraftCrypto({ draftId, crypto: { protocol } }))
    }
  }, [crypto, keys, protocol, draftId, dispatch])

  const { data: lookup } = useLookupMailKeysQuery(
    { protocol: protocol ?? 'smime', emails: recipients },
    { skip: !encrypt || recipients.length === 0 }
  )
  const missing = Object.entries(lookup?.data ?? {})
    .filter(([, hasKey]) => !hasKey)
    .map(([email]) => email)

  // No key (or protocol disabled for the domain): nothing to offer
  if (!anyEnabled || !keys || (!protocol && used.length < 2)) return null

  if (!protocol) {
    return (
      <p
        className="text-muted-foreground border-t px-3 py-1 text-sm"
        data-testid="compose-crypto-options"
      >
        {t('compose_mixed_keys.string')}
      </p>
    )
  }

  const update = (patch: Partial<MailCryptoOptions>) =>
    dispatch(setDraftCrypto({ draftId, crypto: { ...patch, protocol } }))

  return (
    <div
      className="flex flex-wrap items-center gap-3 border-t px-3 py-1 text-sm"
      data-testid="compose-crypto-options"
    >
      <label className="flex items-center gap-1">
        <input
          type="checkbox"
          aria-label={t('compose_sign.string')}
          checked={sign}
          onChange={(e) => update({ sign: e.target.checked })}
        />
        {t('compose_sign.string')}
      </label>
      <label className="flex items-center gap-1">
        <input
          type="checkbox"
          aria-label={t('compose_encrypt.string')}
          checked={encrypt}
          onChange={(e) => update({ encrypt: e.target.checked })}
        />
        {t('compose_encrypt.string')}
      </label>
      {(sign || encrypt) && (
        <span
          className="text-muted-foreground"
          data-testid="compose-crypto-protocol"
        >
          {PROTOCOL_LABEL[protocol]}
        </span>
      )}
      {encrypt && hasBcc && (
        <span className="text-destructive">
          {t('compose_bcc_refused.string')}
        </span>
      )}
      {encrypt && lookup && (
        <span
          className={missing.length ? 'text-destructive' : 'text-green-600'}
        >
          {missing.length
            ? t('compose_missing_keys.string', { emails: missing.join(', ') })
            : t('compose_all_keys.string')}
        </span>
      )}
    </div>
  )
}

export default memo(ComposeCryptoOptions)
