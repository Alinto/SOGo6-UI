import { sanitizeEmailHtml } from '@/features/mails/components/mail/utils'
import type { Identity } from '@/features/user-profile/profile-types'
import { normalizeSignatures } from '@/features/user-profile/utils/signatures'

/**
 * Editor config key read by the SignatureWidget plugin.
 * `isKnownSignature` tells whether an HTML string is one of the user's own
 * signatures: only those may be upcast into a signature widget.
 */
export const SIGNATURE_WIDGET_CONFIG_KEY = 'signatureWidget'

export interface SignatureWidgetConfig {
  isKnownSignature: (content: string) => boolean
}

/**
 * Sanitize a signature before it is injected with innerHTML in the editor or
 * written into the sent HTML. Remote content stays allowed: signatures often
 * carry a remote logo, and the content is the user's own.
 */
export function sanitizeSignatureHtml(content: string): string {
  return sanitizeEmailHtml(content, { allowRemoteContent: true })
}

/** Every non-empty signature of the given identities. */
export function collectIdentitySignatures(
  identities: ReadonlyArray<Pick<Identity, 'signatures'> | null | undefined>
): Set<string> {
  const signatures = new Set<string>()
  for (const identity of identities) {
    for (const { content } of normalizeSignatures(identity?.signatures)) {
      if (typeof content === 'string' && content.trim() !== '') {
        signatures.add(content)
      }
    }
  }
  return signatures
}

/**
 * Whether a `data-content` value read from HTML (a quoted mail, a draft) is one
 * of the user's signatures. Anything else comes from outside and must not
 * become a signature widget.
 */
export function isKnownSignatureContent(
  content: string | null | undefined,
  knownSignatures: ReadonlySet<string>
): boolean {
  if (!content) return false
  return knownSignatures.has(content)
}
