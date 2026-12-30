'use client'

import MailLabelBadge from '@/features/mails/components/mail/mail-label-badge'
import { useMailTagDisplayName } from '@/features/mails/hooks/use-mail-tag-display-name'
import { matchMailLabels } from '@/features/mails/utils/match-mail-labels'
import { useGetUserPreferencesQuery } from '@/features/user-settings/store/user-preferences-api'
import { Fragment, useMemo } from 'react'

/** Read between two names, which a screen reader would run together. */
const SPOKEN_SEPARATOR = ', '

export type MailListLabelsProps = {
  flags?: string[]
}

export default function MailListLabels({ flags = [] }: MailListLabelsProps) {
  const tagDisplayName = useMailTagDisplayName()
  const { data } = useGetUserPreferencesQuery()

  const categories = useMemo(
    () => data?.data.USER_MAIL_CATEGORY_SETTINGS?.SOGO_U_MAIL_CATEGORIES ?? [],
    [data]
  )

  const labels = useMemo(
    () => matchMailLabels(flags, categories),
    [flags, categories]
  )

  if (labels.length === 0) return null

  return (
    <span className="flex shrink-0 items-center gap-1">
      {labels.map((label, index) => (
        <Fragment key={label.name}>
          {index > 0 && <span className="sr-only">{SPOKEN_SEPARATOR}</span>}
          <MailLabelBadge
            name={label.name}
            color={label.color}
            displayName={tagDisplayName(label)}
            size="sm"
          />
        </Fragment>
      ))}
    </span>
  )
}
