'use client'

import LabelPicker, {
  type LabelPickerTexts,
} from '@/components/labels/label-picker'
import { useTranslations } from 'next-intl'
import { memo, useMemo, type ReactNode } from 'react'
import type { CalendarTag } from '../../calendars-types'
import { useCalendarLabelDisplayName } from '../../hooks/use-calendar-label-display-name'

type EventLabelPickerProps = {
  /** Values stored in the event: label names (keys for built-in labels). */
  value: string[]
  onChange: (value: string[]) => void
  /** Labels of the user preferences, the ones that can be chosen. */
  labels: CalendarTag[]
  disabled?: boolean
  /** Heading of the field, above the labels and the "Add label" button. */
  title: ReactNode
}

/**
 * Chooses the labels of an event among the user's labels. The event stores
 * each label by its name: the untranslated key of a built-in label. A value
 * no label matches (imported event, renamed label) stays listed, in grey, and
 * can only be removed.
 */
function EventLabelPicker({
  value,
  onChange,
  labels,
  disabled = false,
  title,
}: EventLabelPickerProps) {
  const t = useTranslations('CALENDARS')
  const displayName = useCalendarLabelDisplayName()
  const texts = useMemo<LabelPickerTexts>(
    () => ({
      choose: t('eventForm.labels.choose.string'),
      empty: t('eventForm.labels.empty.string'),
      group: t('eventForm.labels.label.string'),
      remove: (label) => t('eventForm.labels.remove.string', { label }),
      unknown: (label) => t('eventLabels.unknown.string', { label }),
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

export default memo(EventLabelPicker)
