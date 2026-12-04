import { getErrorCode } from '@/lib/redux/api/error-handlers'

/** Backend error codes of the MFA endpoints (SOGo6-server app/utils/errors.py) */
export const MFA_ERROR = {
  SESSION_INVALID: 'S000218',
  CODE_INVALID: 'S000219',
  TOO_MANY_ATTEMPTS: 'S000220',
  ENFORCED: 'S000221',
  METHOD_NOT_ALLOWED: 'S000222',
  PROVIDER_REQUIRED: 'S000223',
  NO_PENDING_ENROLLMENT: 'S000224',
  DISABLED: 'S000225',
  NOT_SET: 'S000226',
  CODE_REQUIRED: 'S000227',
  SECRET_UNREADABLE: 'S000228',
  PASSWORD_REQUIRED: 'S000229',
  PASSWORD_INVALID: 'S000230',
  SESSION_KILLED: 'S000231',
} as const

const ERROR_KEYS: Record<string, string> = {
  [MFA_ERROR.SESSION_INVALID]: 'error.session_invalid.string',
  [MFA_ERROR.CODE_INVALID]: 'error.code_invalid.string',
  [MFA_ERROR.TOO_MANY_ATTEMPTS]: 'error.too_many_attempts.string',
  [MFA_ERROR.ENFORCED]: 'error.enforced.string',
  [MFA_ERROR.NO_PENDING_ENROLLMENT]: 'error.no_pending_enrollment.string',
  [MFA_ERROR.CODE_REQUIRED]: 'error.code_required.string',
  [MFA_ERROR.SECRET_UNREADABLE]: 'error.secret_unreadable.string',
  [MFA_ERROR.PASSWORD_REQUIRED]: 'error.password_required.string',
  [MFA_ERROR.PASSWORD_INVALID]: 'error.password_invalid.string',
  [MFA_ERROR.SESSION_KILLED]: 'error.session_killed.string',
}

/** Translation key (namespace MFA) for an error of an MFA endpoint */
export function mfaErrorKey(error: unknown): string {
  const code = getErrorCode(error)
  return (code && ERROR_KEYS[code]) || 'error.generic.string'
}

/**
 * At login, the MFA session is gone: expired or consumed (SESSION_INVALID), or
 * deleted after too many wrong codes (SESSION_KILLED). The user must type the
 * password again.
 *
 * TOO_MANY_ATTEMPTS is not one of them: it is the per user / per IP rate limit,
 * which keeps the MFA session (the user can retry later).
 */
export function isMfaLoginSessionLost(error: unknown): boolean {
  const code = getErrorCode(error)
  return code === MFA_ERROR.SESSION_INVALID || code === MFA_ERROR.SESSION_KILLED
}
