'use client'

import { resolveLabels } from '@/components/labels/label-utils'
import { useTranslations } from 'next-intl'
import { memo, useMemo } from 'react'
import { useContactLabelDisplayName } from '../../hooks/use-contact-label-display-name'
import { useContactPreferenceLabels } from './contact-labels-context'

/** Most dots drawn on a row; the rest are counted (`+N`). */
export const MAX_CONTACT_LABEL_DOTS = 3

/**
 * Labels of a contact in the list: one color dot per label (grey when
 * unknown), their names in the tooltip and for screen readers.
 */
function ContactLabelDots({ categories }: { categories?: string[] }) {
  const t = useTranslations('ADDRESS_BOOKS_LIST')
  const displayName = useContactLabelDisplayName()
  const labels = useContactPreferenceLabels()
  const resolved = useMemo(
    () => resolveLabels(categories, labels),
    [categories, labels]
  )

  if (resolved.length === 0) return null

  const names = t('labels.string', {
    labels: resolved.map((label) => displayName(label)).join(', '),
  })
  // Set apart from the name of the contact, read just before.
  const spokenNames = `, ${names}`
  const hidden = resolved.length - MAX_CONTACT_LABEL_DOTS

  return (
    <span
      className="flex shrink-0 items-center gap-1"
      title={names}
      data-testid="contact-label-dots"
    >
      {resolved.slice(0, MAX_CONTACT_LABEL_DOTS).map((label) => (
        <span
          key={label.name}
          aria-hidden="true"
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: label.color }}
        />
      ))}
      {hidden > 0 && (
        <span aria-hidden="true" className="text-muted-foreground text-xs">
          +{hidden}
        </span>
      )}
      <span className="sr-only">{spokenNames}</span>
    </span>
  )
}

export default memo(ContactLabelDots)
