'use client'

import LabelsFilterGroup from '@/components/labels/labels-filter-group'
import { settingsSectionHref } from '@/features/user-settings/settings-groups'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { useTranslations } from 'next-intl'
import { memo } from 'react'
import { useContactLabelDisplayName } from '../../hooks/use-contact-label-display-name'
import { useContactLabelOptions } from '../../hooks/use-contact-label-options'
import {
  clearLabelFilter,
  selectAddressBooksUi,
  toggleLabelFilter,
} from '../../store/address-books-ui-slice'

/**
 * Label filter of the contact list: the user's contact labels (preferences).
 * Checking labels shows only the contacts having at least one of them, in
 * the displayed address book; distribution lists have no label.
 */
function ContactLabelsFilter() {
  const t = useTranslations('ADDRESS_BOOKS_SIDEBAR')
  const dispatch = useAppDispatch()
  const displayName = useContactLabelDisplayName()
  const { labels } = useContactLabelOptions()
  const { labelFilter } = useAppSelector(selectAddressBooksUi)

  return (
    <LabelsFilterGroup
      labels={labels}
      selected={labelFilter}
      onToggle={(name) => dispatch(toggleLabelFilter(name))}
      onClear={() => dispatch(clearLabelFilter())}
      displayName={displayName}
      texts={{
        title: t('labels.title.string'),
        clear: t('labels.clear.string'),
        manage: t('labels.manage.string'),
      }}
      manageHref={settingsSectionHref('contacts', 'address-books')}
      dotTestId="contact-label-filter-dot"
    />
  )
}

export default memo(ContactLabelsFilter)
