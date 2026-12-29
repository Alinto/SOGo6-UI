'use client'

import LabelPicker, {
  type LabelPickerTexts,
} from '@/components/labels/label-picker'
import { useCalendarLabelDisplayName } from '@/features/calendars/hooks/use-calendar-label-display-name'
import { useCalendarLabelOptions } from '@/features/calendars/hooks/use-calendar-label-options'
import { useTranslations } from 'next-intl'
import { memo, useMemo, type ReactNode } from 'react'

type TaskLabelPickerProps = {
  /** Values stored in the task: label names (keys for built-in labels). */
  value: string[]
  onChange: (value: string[]) => void
  disabled?: boolean
  /** Heading of the field, facing the "Add label" button. */
  title?: ReactNode
}

/**
 * Chooses the labels of a task among the user's calendar labels (tasks and
 * events share them). The task stores each label by its name: the
 * untranslated key of a built-in label. A value no label matches (imported
 * task, renamed label) stays listed, in grey, and can only be removed.
 */
function TaskLabelPicker({
  value,
  onChange,
  disabled = false,
  title = null,
}: TaskLabelPickerProps) {
  const t = useTranslations('TASKS')
  const { labels } = useCalendarLabelOptions()
  const displayName = useCalendarLabelDisplayName()
  const texts = useMemo<LabelPickerTexts>(
    () => ({
      choose: t('labels.choose.string'),
      empty: t('labels.empty.string'),
      group: t('labels.group.string'),
      remove: (label) => t('labels.remove.string', { label }),
      unknown: (label) => t('labels.unknown.string', { label }),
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

export default memo(TaskLabelPicker)
