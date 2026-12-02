import type { Signature } from '@/features/user-profile/profile-types'

/** Signatures as stored by the server before the list format: `{ name: content }`. */
type LegacySignatures = Record<string, string>

/** Message types the signature preference (`SOGO_U_USE_SIGNATURE`) applies to. */
export type SignatureMessageType = 'new' | 'reply' | 'forward'

/**
 * The signatures of an identity as a list. Accepts the legacy
 * `{ name: content }` format still found in cached or offline data.
 */
export function normalizeSignatures(
  signatures: Signature[] | LegacySignatures | null | undefined
): Signature[] {
  if (!signatures) return []
  if (Array.isArray(signatures)) return signatures
  return Object.entries(signatures).map(([name, content]) => ({
    name,
    content,
    isDefault: false,
  }))
}

/** Content of the signature with the given name, or '' when there is none. */
export function getSignatureContent(
  signatures: Signature[] | LegacySignatures | null | undefined,
  name: string | null
): string {
  if (name === null) return ''
  return (
    normalizeSignatures(signatures).find((signature) => signature.name === name)
      ?.content ?? ''
  )
}

/** Name of the default signature of an identity, or null when it has none. */
export function getDefaultSignatureName(
  signatures: Signature[] | LegacySignatures | null | undefined
): string | null {
  return (
    normalizeSignatures(signatures).find((signature) => signature.isDefault)
      ?.name ?? null
  )
}

/**
 * The signatures with `name` as the only default one; `null` leaves the
 * identity without a default signature.
 */
export function setDefaultSignature(
  signatures: Signature[],
  name: string | null
): Signature[] {
  return signatures.map((signature) => ({
    ...signature,
    isDefault: name !== null && signature.name === name,
  }))
}

/**
 * Signature to insert when a compose window opens or its identity changes:
 * the identity's default one, if the user signs this type of message
 * (`SOGO_U_USE_SIGNATURE`). Otherwise no signature.
 */
export function getComposeSignatureName(
  signatures: Signature[] | LegacySignatures | null | undefined,
  messageType: SignatureMessageType,
  useSignatureOn: ReadonlyArray<string> | null | undefined
): string | null {
  if (!useSignatureOn?.includes(messageType)) return null
  return getDefaultSignatureName(signatures)
}
