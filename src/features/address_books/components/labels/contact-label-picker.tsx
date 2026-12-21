'use client'

import LabelPicker, {
  type LabelPickerTexts,
} from '@/components/labels/label-picker'
import { useTranslations } from 'next-intl'
import { memo, useMemo, type ReactNode } from 'react'
import { useContactLabelDisplayName } from '../../hooks/use-contact-label-display-name'
import { useContactLabelOptions } from '../../hooks/use-contact-label-options'

type ContactLabelPickerProps = {
  /** Values stored in the contact: label names (keys for built-in labels). */
  value: string[]
  onChange: (value: string[]) => void
  disabled?: boolean
  /** Heading of the field: the list then opens from a + button on its right. */
  title?: ReactNode
}

/**
 * Chooses the labels of a contact among the user's contact labels. A built-in
 * label is stored by its untranslated key (`CONTACT_FRIEND`); a value no label
 * matches (import, CardDAV, removed label) stays listed in grey.
 */
function ContactLabelPicker({
  value,
  onChange,
  disabled = false,
  title,
}: ContactLabelPickerProps) {
  const t = useTranslations('CONTACT_FORM')
  const displayName = useContactLabelDisplayName()
  const { labels } = useContactLabelOptions()
  const texts = useMemo<LabelPickerTexts>(
    () => ({
      choose: t('label_picker.choose.string'),
      empty: t('label_picker.empty.string'),
      group: t('labels.string'),
      remove: (label) => t('label_picker.remove.string', { label }),
      unknown: (label) => t('label_unknown.string', { label }),
    }),
    [t]
  )

  return (
    <LabelPicker
      value={value}
      onChange={onChange}
      labels={labels}
      displayName={displayName}
      texts={texts}
      disabled={disabled}
      title={title}
    />
  )
}

export default memo(ContactLabelPicker)
