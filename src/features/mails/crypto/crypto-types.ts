export type MailCryptoProtocol = 'smime' | 'pgp'

export const PROTOCOL_LABEL: Record<MailCryptoProtocol, string> = {
  smime: 'S/MIME',
  pgp: 'OpenPGP',
}

/**
 * Protocols used by the own keys of an account. An account uses only one (the backend
 * refuses a key of the other protocol); two means keys added before this rule.
 */
export function keysProtocols(
  keys: readonly { protocol: MailCryptoProtocol }[]
) {
  return [...new Set(keys.map((key) => key.protocol))]
}

/** A S/MIME certificate or OpenPGP key, as returned by the API (never the private part). */
export interface MailKey {
  hash: string
  scope: 'own' | 'contact'
  source: 'import' | 'manual' | 'collected'
  protocol: MailCryptoProtocol
  account_id: string | null
  email: string
  emails: string[]
  fingerprint: string
  expires_at: number | null
  created_at: number
  metadata: Record<string, unknown>
}

/** `crypto` field of a send request. */
export interface MailCryptoOptions {
  protocol: MailCryptoProtocol
  sign: boolean
  encrypt: boolean
}

export type MailSignatureStatus =
  | 'valid'
  | 'invalid'
  | 'untrusted'
  | 'expired'
  | 'sender_mismatch'
  | 'unknown_key'
  | 'partial'

/** One attribute of a certificate subject / issuer (`name` is snake_case, or the OID if unknown). */
export interface CertificateNameAttribute {
  name: string
  oid: string
  value: string
}

/** GET .../mails/:uid/signer — signer of a signed mail, from its certificate or PGP key. */
export interface MailSigner {
  protocol: MailCryptoProtocol
  status: MailSignatureStatus
  signed_at: string | null
  reason: string | null
  certificate: {
    emails: string[]
    name: string
    /** S/MIME only */
    subject: CertificateNameAttribute[]
    /** S/MIME only */
    issuer: CertificateNameAttribute[]
    serial_number: string | null
    not_before: string | null
    not_after: string | null
    fingerprint: string
    key_algorithm: string | null
    /** PGP only */
    user_ids: string[]
    revoked: boolean | null
  }
}

/** `crypto` block of a mail detail. */
export interface MailCryptoInfo {
  protocol: MailCryptoProtocol | null
  encrypted: boolean
  decrypted: boolean | null
  decrypt_error: 'no_key' | 'too_large' | 'integrity' | 'malformed' | null
  signed: boolean
  signature: {
    status: MailSignatureStatus
    signer: {
      email?: string
      name?: string
      fingerprint?: string
      issuer?: string | null
      not_after?: string | null
      expired_since?: string
    }
    signed_at: string | null
    reason: string | null
  } | null
}

/** POST keys/contacts with dry_run — a correspondent key read but not saved. */
export interface MailKeyPreview {
  protocol: MailCryptoProtocol
  /** Address the key would be filed under */
  email: string
  emails: string[]
  fingerprint: string
  expires_at: number | null
  can_encrypt: boolean
  metadata: Record<string, unknown>
  /** The user already has this key */
  already_known: boolean
}

/** An attached OpenPGP public key (Content-Type application/pgp-keys, or a .asc file that is not a signature). */
export function isAttachedPgpKey(name: string, contentType: string) {
  const type = contentType.toLowerCase()
  if (type === 'application/pgp-keys') return true
  return (
    /\.asc$/i.test(name) &&
    (type === 'application/octet-stream' || type === 'text/plain')
  )
}
