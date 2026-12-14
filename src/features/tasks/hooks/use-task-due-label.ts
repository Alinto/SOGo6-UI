'use client'

import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { useLocale, useTranslations } from 'next-intl'
import { useCallback, useMemo } from 'react'
import {
  formatTaskDue,
  type TaskDueLabel,
  type TaskDueLabelKey,
} from '../utils/task-due-label'

/** Formatter for relative, locale-aware task due dates. */
export function useTaskDueFormatter() {
  const t = useTranslations('TASKS')
  const locale = useLocale()
  const dateLocale = useMemo(() => getDateFnsLocale(locale), [locale])

  const relativeLabel = useCallback(
    (key: TaskDueLabelKey) => {
      switch (key) {
        case 'today':
          return t('due.today.string')
        case 'tomorrow':
          return t('due.tomorrow.string')
        default:
          return t('due.yesterday.string')
      }
    },
    [t]
  )

  return useCallback(
    (due: string | null | undefined, isDone = false): TaskDueLabel | null =>
      formatTaskDue(due, { locale: dateLocale, relativeLabel, isDone }),
    [dateLocale, relativeLabel]
  )
}
