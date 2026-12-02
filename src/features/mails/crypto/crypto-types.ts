export type MailCryptoProtocol = 'smime' | 'pgp'

/** A S/MIME certificate or OpenPGP key, as returned by the API (never the private part). */
export interface MailKey {
  hash: string
  scope: 'own' | 'contact'
  source: 'import' | 'generated' | 'manual' | 'collected'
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
