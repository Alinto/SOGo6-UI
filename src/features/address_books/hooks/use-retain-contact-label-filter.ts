'use client'

import { useAppDispatch } from '@/lib/redux/hooks'
import { useEffect } from 'react'
import { retainLabelFilter } from '../store/address-books-ui-slice'
import { useContactLabelOptions } from './use-contact-label-options'

/**
 * Drops from the label filter the labels removed from the preferences, once
 * they are loaded: such a label is no longer shown, so it could not be
 * unchecked and would keep hiding contacts.
 */
export function useRetainContactLabelFilter() {
  const dispatch = useAppDispatch()
  const { labels, isLoaded } = useContactLabelOptions()

  useEffect(() => {
    if (!isLoaded) return
    dispatch(retainLabelFilter(labels.map((label) => label.name)))
  }, [dispatch, isLoaded, labels])
}
