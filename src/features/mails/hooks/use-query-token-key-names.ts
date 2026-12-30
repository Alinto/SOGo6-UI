'use client'

import { useTranslations } from 'next-intl'
import { useMemo } from 'react'
import type { QueryTokenKey } from '../utils/mail-search-form'

/**
 * Names of the search bar keys as the user reads them ("Sender" for
 * `from`): shown on the chips, and recognized when typed (`Sender:`).
 */
export function useQueryTokenKeyNames(): Record<QueryTokenKey, string> {
  const t = useTranslations('MAILS_COMMONS')
  return useMemo(
    () => ({
      from: t('search.token.from.string'),
      to: t('search.token.to.string'),
      bcc: t('search.token.bcc.string'),
      subject: t('search.token.subject.string'),
      has: t('search.token.has.string'),
      type: t('search.token.type.string'),
      after: t('search.token.after.string'),
      before: t('search.token.before.string'),
      size: t('search.token.size.string'),
      is: t('search.token.is.string'),
      in: t('search.token.in.string'),
      label: t('search.token.label.string'),
      subfolders: t('search.token.subfolders.string'),
      match: t('search.token.match.string'),
    }),
    [t]
  )
}
