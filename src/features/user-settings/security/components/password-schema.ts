import { z } from 'zod'
import {
  getPolicyViolations,
  type PasswordPolicy,
  type PasswordViolation,
} from '../password-policy'

/** Same limit as the backend */
export const PASSWORD_MAX_LENGTH = 512

export interface PasswordSchemaMessages {
  required: string
  tooLong: string
  same: string
  mismatch: string
  policy: (violations: PasswordViolation[]) => string
}

/**
 * Checks made before sending. The backend stays the judge: without policy (LDAP
 * user source, or SQL without US_DB_PWD_POLICY) no rule is guessed here.
 */
export function buildPasswordSchema(
  policy: PasswordPolicy | null,
  messages: PasswordSchemaMessages
) {
  const password = z
    .string()
    .min(1, messages.required)
    .max(PASSWORD_MAX_LENGTH, messages.tooLong)

  return z
    .object({
      password,
      newPassword: password,
      confirmPassword: z.string().min(1, messages.required),
    })
    .superRefine(({ password, newPassword, confirmPassword }, ctx) => {
      const refuse = (
        path: 'newPassword' | 'confirmPassword',
        message: string
      ) => ctx.addIssue({ code: 'custom', path: [path], message })

      if (newPassword === password) refuse('newPassword', messages.same)
      const violations = policy ? getPolicyViolations(newPassword, policy) : []
      if (violations.length > 0)
        refuse('newPassword', messages.policy(violations))
      if (confirmPassword !== newPassword)
        refuse('confirmPassword', messages.mismatch)
    })
}

export type PasswordFormValues = z.infer<ReturnType<typeof buildPasswordSchema>>

export const defaultValues: PasswordFormValues = {
  password: '',
  newPassword: '',
  confirmPassword: '',
}
