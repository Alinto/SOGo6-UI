'use client'

import { useTranslations } from 'next-intl'
import { useCallback, useMemo } from 'react'
import { mailTagDisplayName } from '../utils/searchable-mail-tags'

type DisplayableTag = Parameters<typeof mailTagDisplayName>[0]

/**
 * Display name of a mail label: built-in labels (`$label1`..`$label5`) are
 * translated through static keys; any other name is shown as is.
 */
export function useMailTagDisplayName() {
  const t = useTranslations('US_MAIL_CATEGORY_LABELS')
  const builtInNames = useMemo<Record<string, string>>(
    () => ({
      $label1: t('labels.$label1'),
      $label2: t('labels.$label2'),
      $label3: t('labels.$label3'),
      $label4: t('labels.$label4'),
      $label5: t('labels.$label5'),
    }),
    [t]
  )
  return useCallback(
    (tag: DisplayableTag) =>
      mailTagDisplayName(tag, (name) => builtInNames[name]),
    [builtInNames]
  )
}
