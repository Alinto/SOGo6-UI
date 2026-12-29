import type { DomainUISettings } from '@/features/user-profile/profile-types'

/**
 * Password policy of a SQL user source (US_DB_PWD_*), checked before sending.
 * The backend checks the same rules (SOGo6-server app/utils/password_policy.py):
 * keep the rules and the names of the violations identical. An LDAP server
 * checks its own policy, unknown here.
 *
 * For each class of characters: -1 allowed but not required, 0 forbidden, n at least n.
 */
export interface PasswordPolicy {
  lenMin: number
  /** 0: no limit */
  lenMax: number
  uppercaseMin: number
  lowercaseMin: number
  digitsMin: number
  specialMin: number
  specialAllowed: string
}

export const PASSWORD_VIOLATIONS = [
  'len_min',
  'len_max',
  'len_max_bytes',
  'uppercase_min',
  'uppercase_forbidden',
  'lowercase_min',
  'lowercase_forbidden',
  'digits_min',
  'digits_forbidden',
  'special_min',
  'special_forbidden',
  'special_not_allowed',
] as const

export type PasswordViolation = (typeof PASSWORD_VIOLATIONS)[number]

const FORBIDDEN = 0

/** Policy of the user, null when there is nothing to check here */
export function getPasswordPolicy(
  ui: Partial<DomainUISettings> | undefined
): PasswordPolicy | null {
  if (!ui?.US_DB_PWD_POLICY) return null
  return {
    lenMin: ui.US_DB_PWD_LEN_MIN ?? 1,
    lenMax: ui.US_DB_PWD_LEN_MAX ?? 0,
    uppercaseMin: ui.US_DB_PWD_UPPERCASE_MIN ?? -1,
    lowercaseMin: ui.US_DB_PWD_LOWERCASE_MIN ?? -1,
    digitsMin: ui.US_DB_PWD_DIGITS_MIN ?? -1,
    specialMin: ui.US_DB_PWD_SPECIAL_MIN ?? -1,
    specialAllowed: ui.US_DB_PWD_SPECIAL_ALLOWED ?? '',
  }
}

/** Rules to show to the user, named like the violation they can cause */
export function getPolicyRules(policy: PasswordPolicy): PasswordViolation[] {
  const rules: PasswordViolation[] = ['len_min']
  if (policy.lenMax > 0) rules.push('len_max')
  if (policy.uppercaseMin > 0) rules.push('uppercase_min')
  if (policy.uppercaseMin === FORBIDDEN) rules.push('uppercase_forbidden')
  if (policy.lowercaseMin > 0) rules.push('lowercase_min')
  if (policy.lowercaseMin === FORBIDDEN) rules.push('lowercase_forbidden')
  if (policy.digitsMin > 0) rules.push('digits_min')
  if (policy.digitsMin === FORBIDDEN) rules.push('digits_forbidden')
  if (policy.specialMin > 0) rules.push('special_min')
  rules.push(
    policy.specialMin === FORBIDDEN
      ? 'special_forbidden'
      : 'special_not_allowed'
  )
  return rules
}

/**
 * Rules that this password does not follow. Lengths are in characters, not in
 * UTF-16 units. Letters without case (e.g. Chinese) belong to no class;
 * everything else, space included, is a special character.
 */
export function getPolicyViolations(
  password: string,
  policy: PasswordPolicy
): PasswordViolation[] {
  const chars = Array.from(password)
  const specials = chars.filter((char) => !/[\p{L}\p{Nd}]/u.test(char))
  const count = (pattern: RegExp) =>
    chars.filter((char) => pattern.test(char)).length

  const violations: PasswordViolation[] = []
  if (chars.length < policy.lenMin) violations.push('len_min')
  if (policy.lenMax > 0 && chars.length > policy.lenMax)
    violations.push('len_max')

  const classes = [
    [
      count(/\p{Lu}/u),
      policy.uppercaseMin,
      'uppercase_min',
      'uppercase_forbidden',
    ],
    [
      count(/\p{Ll}/u),
      policy.lowercaseMin,
      'lowercase_min',
      'lowercase_forbidden',
    ],
    [count(/\p{Nd}/u), policy.digitsMin, 'digits_min', 'digits_forbidden'],
    [specials.length, policy.specialMin, 'special_min', 'special_forbidden'],
  ] as const
  for (const [found, minimum, tooFew, forbidden] of classes) {
    if (minimum === FORBIDDEN && found > 0) violations.push(forbidden)
    else if (found < minimum) violations.push(tooFew)
  }

  const allowed = Array.from(policy.specialAllowed)
  if (
    policy.specialMin !== FORBIDDEN &&
    specials.some((char) => !allowed.includes(char))
  )
    violations.push('special_not_allowed')
  return violations
}
