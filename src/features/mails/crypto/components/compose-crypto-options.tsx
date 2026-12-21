'use client'

/**
 * Minimal compose controls for the mail signature / encryption.
 * Functional only: the final design comes later.
 *
 * An account uses one protocol (S/MIME or OpenPGP), set by its keys in
 * Settings > Signature and encryption: no choice here. The options only show
 * when the From address has a key (the server refuses the others).
 *
 * "Encrypt" ticks itself when every recipient (To, Cc, Bcc) has a key, and
 * unticks when one has none, until the user sets it: then the user's choice stays.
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
  type MailKey,
} from '../crypto-types'

interface ComposeCryptoOptionsProps {
  draftId: string
  /** Mail account the draft is sent from */
  accountId: string
  /** From address of the draft */
  fromEmail?: string
  crypto: MailCryptoOptions | null
  /** True once the user has ticked or unticked "Encrypt" */
  encryptSetByUser?: boolean
  /** To + Cc + Bcc addresses */
  recipients: string[]
  /** True while "Encrypt" is ticked and the recipients' keys are being checked: the send waits */
  onPendingChange?: (pending: boolean) => void
}

/** Own keys usable for the From address (all of them when it is unknown). */
function keysForSender(keys: readonly MailKey[], fromEmail?: string) {
  const from = fromEmail?.trim().toLowerCase()
  if (!from) return keys
  return keys.filter((key) =>
    (key.emails?.length ? key.emails : [key.email]).some(
      (email) => email.toLowerCase() === from
    )
  )
}

function ComposeCryptoOptions({
  draftId,
  accountId,
  fromEmail,
  crypto,
  encryptSetByUser = false,
  recipients,
  onPendingChange,
}: ComposeCryptoOptionsProps) {
  const t = useTranslations('MAIL_CRYPTO')
  const dispatch = useAppDispatch()
  const { smimeEnabled, pgpEnabled } = useProfile()
  const anyEnabled = smimeEnabled || pgpEnabled

  // currentData: never the keys of the previous account while the new ones load
  const { currentData: keys, isError: keysError } = useGetOwnMailKeysQuery(
    accountId,
    { skip: !anyEnabled }
  )
  const senderKeys = keysForSender(keys?.data ?? [], fromEmail)
  const used = keysProtocols(senderKeys)
  const enabled = { smime: smimeEnabled, pgp: pgpEnabled }
  // The protocol of the sender, if its keys are of one protocol only, enabled for the domain
  const protocol = used.length === 1 && enabled[used[0]] ? used[0] : null
  // The copy in Sent is encrypted for the sender: its key must allow it
  const canEncrypt = senderKeys.some(
    (key) => key.metadata?.can_encrypt !== false
  )

  const sign = Boolean(protocol && crypto?.sign)
  const encrypt = Boolean(protocol && canEncrypt && crypto?.encrypt)

  // Keep the draft in line with what the sender can do (sender changed, keys
  // changed, protocols disabled): the draft options are what the send uses, so
  // they never ask more than the checkboxes show, even after a choice of the user.
  // Keys that failed to load hide the checkboxes: the options are dropped too
  useEffect(() => {
    if (!crypto || (anyEnabled && !keys && !keysError)) return
    if ((!anyEnabled || !protocol) && (crypto.sign || crypto.encrypt)) {
      dispatch(
        setDraftCrypto({ draftId, crypto: { sign: false, encrypt: false } })
      )
      return
    }
    if (!protocol) return
    const patch: Partial<MailCryptoOptions> = {}
    if (crypto.protocol !== protocol) patch.protocol = protocol
    if (!canEncrypt && crypto.encrypt) patch.encrypt = false
    if (Object.keys(patch).length > 0) {
      dispatch(setDraftCrypto({ draftId, crypto: patch }))
    }
  }, [
    crypto,
    keys,
    keysError,
    anyEnabled,
    protocol,
    canEncrypt,
    draftId,
    dispatch,
  ])

  // Asked as soon as encryption is possible: it decides the automatic "Encrypt"
  const lookupSkipped = !protocol || !canEncrypt || recipients.length === 0
  const { currentData: lookup } = useLookupMailKeysQuery(
    { protocol: protocol ?? 'smime', emails: recipients },
    { skip: lookupSkipped }
  )
  const missing = Object.entries(lookup?.data ?? {})
    .filter(([, hasKey]) => !hasKey)
    .map(([email]) => email)

  // Automatic "Encrypt": every recipient has a key (until the user chooses)
  const autoEncrypt = lookupSkipped
    ? false
    : lookup
      ? missing.length === 0
      : null // answer pending: keep the current state
  useEffect(() => {
    if (!protocol || encryptSetByUser || autoEncrypt === null) return
    if (Boolean(crypto?.encrypt) !== autoEncrypt) {
      dispatch(
        setDraftCrypto({
          draftId,
          crypto: { protocol, encrypt: autoEncrypt },
        })
      )
    }
  }, [
    protocol,
    encryptSetByUser,
    autoEncrypt,
    crypto?.encrypt,
    draftId,
    dispatch,
  ])

  // "Encrypt" ticked for recipients not checked yet (one just added): the send
  // waits for the answer, so it never goes out before the missing keys show
  const pending = encrypt && !lookupSkipped && !lookup
  useEffect(() => {
    onPendingChange?.(pending)
  }, [pending, onPendingChange])
  useEffect(() => () => onPendingChange?.(false), [onPendingChange])

  // No key for the sender (or protocol disabled for the domain): nothing to offer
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

  const update = (patch: Partial<MailCryptoOptions>, byUser = false) =>
    dispatch(
      setDraftCrypto({
        draftId,
        crypto: { ...patch, protocol },
        ...(byUser ? { encryptSetByUser: true } : {}),
      })
    )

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
      {canEncrypt && (
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            aria-label={t('compose_encrypt.string')}
            checked={encrypt}
            onChange={(e) => update({ encrypt: e.target.checked }, true)}
          />
          {t('compose_encrypt.string')}
        </label>
      )}
      {(sign || encrypt) && (
        <span
          className="text-muted-foreground"
          data-testid="compose-crypto-protocol"
        >
          {PROTOCOL_LABEL[protocol]}
        </span>
      )}
      {pending && (
        <span
          className="text-muted-foreground"
          data-testid="compose-crypto-checking"
        >
          {t('compose_checking_keys.string')}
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
