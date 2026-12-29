import { getErrorCode, getErrorStatus } from '@/lib/redux/api/error-handlers'
import { PASSWORD_VIOLATIONS, type PasswordViolation } from './password-policy'

/** Backend error codes of POST /password (SOGo6-server app/utils/errors.py) */
export const PASSWORD_ERROR = {
  LOGIN_BLOCKED: 'S000233',
  DISABLED: 'S000930',
  SSO: 'S000931',
  WRONG_CURRENT: 'S000932',
  SAME: 'S000933',
  POLICY: 'S000934',
  REFUSED_BY_LDAP: 'S000935',
  ALGO_NOT_WRITABLE: 'S000936',
  FAILED: 'S000937',
  UNCERTAIN: 'S000938',
} as const

const LDAP_REASONS = [
  'passwordModNotAllowed',
  'mustSupplyOldPassword',
  'insufficientPasswordQuality',
  'passwordTooShort',
  'passwordTooYoung',
  'passwordInHistory',
  'passwordTooLong',
] as const

export type LdapReason = (typeof LDAP_REASONS)[number]

/** Where to show an error, and which one */
export type PasswordError =
  | { field: 'password'; kind: 'wrongCurrent' }
  | { field: 'newPassword'; kind: 'same' }
  | { field: 'newPassword'; kind: 'policy'; violations: PasswordViolation[] }
  | { field: 'newPassword'; kind: 'ldap'; reason: LdapReason }
  | {
      field: 'root'
      kind: 'blocked' | 'accountLocked' | 'unavailable' | 'failed' | 'uncertain'
    }

function getErrorData(error: unknown): Record<string, unknown> {
  const body = (error as { data?: { data?: unknown } } | undefined)?.data
  const data = typeof body === 'object' && body !== null ? body.data : null
  return typeof data === 'object' && data !== null
    ? (data as Record<string, unknown>)
    : {}
}

function parseViolations(value: unknown): PasswordViolation[] {
  const names: unknown[] = Array.isArray(value) ? value : []
  return PASSWORD_VIOLATIONS.filter((name) => names.includes(name))
}

/** Error of the changePassword mutation (unwrap), ready to be shown in the form */
export function parsePasswordError(error: unknown): PasswordError {
  const data = getErrorData(error)
  switch (getErrorCode(error)) {
    case PASSWORD_ERROR.WRONG_CURRENT:
      return { field: 'password', kind: 'wrongCurrent' }
    case PASSWORD_ERROR.SAME:
      return { field: 'newPassword', kind: 'same' }
    case PASSWORD_ERROR.POLICY:
      return {
        field: 'newPassword',
        kind: 'policy',
        violations: parseViolations(data.violations),
      }
    case PASSWORD_ERROR.REFUSED_BY_LDAP:
      if (data.ppolicy === 'accountLocked')
        return { field: 'root', kind: 'accountLocked' }
      return {
        field: 'newPassword',
        kind: 'ldap',
        reason:
          LDAP_REASONS.find((reason) => reason === data.ppolicy) ??
          'insufficientPasswordQuality',
      }
    case PASSWORD_ERROR.LOGIN_BLOCKED:
      return { field: 'root', kind: 'blocked' }
    case PASSWORD_ERROR.DISABLED:
    case PASSWORD_ERROR.SSO:
      return { field: 'root', kind: 'unavailable' }
    case PASSWORD_ERROR.UNCERTAIN:
      return { field: 'root', kind: 'uncertain' }
    case PASSWORD_ERROR.ALGO_NOT_WRITABLE:
    case PASSWORD_ERROR.FAILED:
      return { field: 'root', kind: 'failed' }
    default: {
      // Timeout, connection lost or error of a proxy: the backend may have changed it
      const status = getErrorStatus(error)
      return {
        field: 'root',
        kind: status !== null && status < 500 ? 'failed' : 'uncertain',
      }
    }
  }
}
