'use client'

import LabelBadges from '@/components/labels/label-badges'
import { resolveLabels } from '@/components/labels/label-utils'
import { useTranslations } from 'next-intl'
import { memo, useMemo } from 'react'
import { useContactLabelDisplayName } from '../../hooks/use-contact-label-display-name'
import { useContactLabelOptions } from '../../hooks/use-contact-label-options'

/** Labels of a contact as colored, translated badges (grey when unknown). */
function ContactLabelBadges({ categories }: { categories?: string[] }) {
  const t = useTranslations('CONTACT_FORM')
  const displayName = useContactLabelDisplayName()
  const { labels } = useContactLabelOptions()
  const resolved = useMemo(
    () => resolveLabels(categories, labels),
    [categories, labels]
  )

  return (
    <LabelBadges
      labels={resolved}
      displayName={displayName}
      unknownTitle={(label) => t('label_unknown.string', { label })}
      className="px-2"
    />
  )
}

export default memo(ContactLabelBadges)
