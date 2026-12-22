'use client'

import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import React, { memo } from 'react'
import { ImapMessagesList } from '../mails-types'

interface MailListItemCheckboxProps {
  isSelected: boolean
  data: ImapMessagesList
  onHandleCheckboxClick: (_e: React.MouseEvent, _item: ImapMessagesList) => void
  wrapperClassName?: string
  checkboxClassName?: string
  tabIndex?: number
}

const MailListItemCheckbox: React.FC<MailListItemCheckboxProps> = ({
  isSelected,
  data,
  onHandleCheckboxClick,
  wrapperClassName,
  checkboxClassName,
  tabIndex,
}) => {
  const t = useTranslations('MAILS_LIST')

  return (
    <span className={cn('shrink-0', wrapperClassName)}>
      <button
        type="button"
        data-testid="mail-list-item-checkbox"
        role="checkbox"
        tabIndex={tabIndex}
        aria-checked={isSelected}
        aria-label={t('actions.select_mail_named.string', {
          subject: data.subject ?? '',
        })}
        className="hover:bg-muted/70 focus-visible:ring-ring relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:ring-1 focus-visible:outline-hidden"
        onClick={(e) => onHandleCheckboxClick(e, data)}
      >
        <Checkbox
          className={cn(
            'bg-background pointer-events-none shrink-0',
            checkboxClassName
          )}
          checked={isSelected}
          tabIndex={-1}
          aria-hidden
        />
      </button>
    </span>
  )
}

export default memo(MailListItemCheckbox)
