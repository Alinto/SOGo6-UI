'use client'

import { useTranslations } from 'next-intl'
import { useEffect } from 'react'
import * as z from 'zod'

type Translate = ReturnType<typeof useTranslations<'COMMONS.form_errors'>>

/** Text of the errors a schema gives no message for. */
export function createFormErrorMap(t: Translate): z.core.$ZodErrorMap {
  return (issue) => {
    switch (issue.code) {
      case 'invalid_type':
        return issue.input === undefined ||
          issue.input === null ||
          Number.isNaN(issue.input)
          ? t('required.string')
          : t('invalid.string')
      case 'too_small': {
        const min = Number(issue.minimum)
        if (issue.origin === 'string') {
          return min <= 1
            ? t('required.string')
            : t('too_short.string', { min })
        }
        if (issue.origin === 'array' && min <= 1) return t('required.string')
        return issue.origin === 'number'
          ? t('number_min.string', { min })
          : undefined
      }
      case 'too_big': {
        const max = Number(issue.maximum)
        if (issue.origin === 'string') return t('too_long.string', { max })
        return issue.origin === 'number'
          ? t('number_max.string', { max })
          : undefined
      }
      case 'invalid_format':
        if (issue.format === 'email') return t('email.string')
        if (issue.format === 'url') return t('url.string')
        return t('invalid.string')
      case 'invalid_value':
        return t('invalid.string')
      default:
        return undefined
    }
  }
}

/**
 * Zod's own messages are technical and in English ("Too small: expected string
 * to have >=1 characters"), and forms show and announce them as they are.
 */
export function LocalizedFormErrors() {
  const t = useTranslations('COMMONS.form_errors')

  useEffect(() => {
    z.config({ customError: createFormErrorMap(t) })
  }, [t])

  return null
}
