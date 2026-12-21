'use client'

import type { PreferenceLabel } from '@/components/labels/label-utils'
import { useTranslations } from 'next-intl'
import { useCallback, useMemo } from 'react'

/**
 * Display name of a contact label: built-in labels are stored under an
 * untranslated key (`CONTACT_FRIEND`) and translated through static keys, also
 * when the label is no longer in the preferences. Any other name is shown as
 * is.
 */
export function useContactLabelDisplayName() {
  const t = useTranslations('US_ADDRESS_BOOKS')
  const builtInNames = useMemo<Record<string, string>>(
    () => ({
      CONTACT_COLLEAGUE: t('labels.CONTACT_COLLEAGUE'),
      CONTACT_COMPETITOR: t('labels.CONTACT_COMPETITOR'),
      CONTACT_CUSTOMER: t('labels.CONTACT_CUSTOMER'),
      CONTACT_FRIEND: t('labels.CONTACT_FRIEND'),
      CONTACT_FAMILY: t('labels.CONTACT_FAMILY'),
      CONTACT_BUSINESS_PARTNER: t('labels.CONTACT_BUSINESS_PARTNER'),
      CONTACT_PROVIDER: t('labels.CONTACT_PROVIDER'),
      CONTACT_PRESS: t('labels.CONTACT_PRESS'),
      CONTACT_VIP: t('labels.CONTACT_VIP'),
    }),
    [t]
  )
  return useCallback(
    (label: Pick<PreferenceLabel, 'name'>) =>
      (Object.hasOwn(builtInNames, label.name)
        ? builtInNames[label.name]
        : undefined) || label.name,
    [builtInNames]
  )
}
