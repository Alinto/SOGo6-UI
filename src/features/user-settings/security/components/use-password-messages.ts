import { useTranslations } from 'next-intl'
import { useMemo } from 'react'
import type { LdapReason, PasswordError } from '../password-errors'
import type { PasswordPolicy, PasswordViolation } from '../password-policy'
import type { PasswordSchemaMessages } from './password-schema'

interface PasswordMessages extends PasswordSchemaMessages {
  /** Message of an error of the backend */
  error: (error: PasswordError) => string
}

/** Texts of the rules and errors of the password form */
export function usePasswordMessages(
  policy: PasswordPolicy | null
): PasswordMessages {
  const t = useTranslations('FORM_PASSWORD')

  return useMemo(() => {
    // The same sentence tells the rule under the field and the error
    const rules: Record<PasswordViolation, () => string> = {
      len_min: () => t('rule.len_min.string', { count: policy?.lenMin ?? 0 }),
      len_max: () => t('rule.len_max.string', { count: policy?.lenMax ?? 0 }),
      len_max_bytes: () => t('rule.len_max_bytes.string'),
      uppercase_min: () =>
        t('rule.uppercase_min.string', { count: policy?.uppercaseMin ?? 0 }),
      uppercase_forbidden: () => t('rule.uppercase_forbidden.string'),
      lowercase_min: () =>
        t('rule.lowercase_min.string', { count: policy?.lowercaseMin ?? 0 }),
      lowercase_forbidden: () => t('rule.lowercase_forbidden.string'),
      digits_min: () =>
        t('rule.digits_min.string', { count: policy?.digitsMin ?? 0 }),
      digits_forbidden: () => t('rule.digits_forbidden.string'),
      special_min: () =>
        t('rule.special_min.string', { count: policy?.specialMin ?? 0 }),
      special_forbidden: () => t('rule.special_forbidden.string'),
      special_not_allowed: () =>
        t('rule.special_not_allowed.string', {
          characters: policy?.specialAllowed ?? '',
        }),
    }
    const ldap: Record<LdapReason, () => string> = {
      passwordModNotAllowed: () => t('ldap.mod_not_allowed.string'),
      mustSupplyOldPassword: () => t('error.failed.string'),
      insufficientPasswordQuality: () => t('ldap.quality.string'),
      passwordTooShort: () => t('ldap.too_short.string'),
      passwordTooYoung: () => t('ldap.too_young.string'),
      passwordInHistory: () => t('ldap.in_history.string'),
      passwordTooLong: () => t('ldap.too_long.string'),
    }
    const policyMessage = (violations: PasswordViolation[]) =>
      violations.length > 0
        ? violations.map((violation) => rules[violation]()).join(' ')
        : ldap.insufficientPasswordQuality()

    return {
      required: t('error.required.string'),
      tooLong: t('error.too_long.string'),
      same: t('error.same.string'),
      mismatch: t('error.mismatch.string'),
      policy: policyMessage,
      error: (error) => {
        switch (error.kind) {
          case 'wrongCurrent':
            return t('error.wrong_current.string')
          case 'same':
            return t('error.same.string')
          case 'policy':
            return policyMessage(error.violations)
          case 'ldap':
            return ldap[error.reason]()
          case 'blocked':
            return t('error.blocked.string')
          case 'accountLocked':
            return t('error.account_locked.string')
          case 'unavailable':
            return t('error.unavailable.string')
          case 'uncertain':
            return t('error.uncertain.string')
          case 'failed':
            return t('error.failed.string')
        }
      },
    }
  }, [t, policy])
}
