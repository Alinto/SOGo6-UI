'use client'
import { z } from 'zod'

type PasswordTranslator = (
  key: string,
  values?: Record<string, number>
) => string

const createPasswordSchema = (t: PasswordTranslator) =>
  z.object({
    password: z.string(),
    newPassword: z
      .string()
      .min(8, t('errors.min.string', { min: 8 }))
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
        t('errors.complexity.string')
      ),
    confirmPassword: z.string().min(8, t('errors.min.string', { min: 8 })),
  })

const defaultValues = {
  password: '',
  newPassword: '',
  confirmPassword: '',
}

export { createPasswordSchema, defaultValues }
