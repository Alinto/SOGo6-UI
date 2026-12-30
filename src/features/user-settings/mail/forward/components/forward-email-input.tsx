'use client'

import { useContactSearchMinLength } from '@/features/address_books/hooks/use-contact-search-min-length'
import { useRecipientSuggestions } from '@/features/address_books/hooks/use-recipient-suggestions'
import type { EmailSuggestion } from '@/features/user-settings/components/email-suggestion-list'
import TaggedEmailInput from '@/features/user-settings/components/tagged-email-input'
import { MAX_FORWARD_ADDRESSES } from '@/features/user-settings/mail/forward/mail-forward-constants'
import { useTranslations } from 'next-intl'
import { useEffect, useMemo, useState, type AriaAttributes } from 'react'
import { FieldErrors } from 'react-hook-form'

const SEARCH_DEBOUNCE_MS = 300

interface ForwardEmailInputProps {
  tags: { id: string; value: string }[]
  remove: (index: number) => void
  handleAdd: (value: string) => boolean | void
  errors?: FieldErrors
  name: string
  maxTags?: number
  disabled?: boolean
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: AriaAttributes['aria-invalid']
}

// The same address can come from the directory and from several address books.
function uniqueByEmail(suggestions: EmailSuggestion[]): EmailSuggestion[] {
  const byEmail = new Map<string, EmailSuggestion>()
  for (const { email, name } of suggestions) {
    const key = email.trim().toLowerCase()
    const known = byEmail.get(key)
    if (!known) byEmail.set(key, { email, name })
    else if (!known.name && name) byEmail.set(key, { ...known, name })
  }
  return [...byEmail.values()]
}

function ForwardEmailInput(props: ForwardEmailInputProps) {
  const t = useTranslations('US_MAIL_FORWARD')
  const minLength = useContactSearchMinLength()
  const limitReached =
    props.tags.length >= (props.maxTags ?? MAX_FORWARD_ADDRESSES)
  const query = (props.value ?? '').trim()
  const [debouncedQuery, setDebouncedQuery] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  const { suggestions, isFetching, isError } = useRecipientSuggestions(
    debouncedQuery,
    props.disabled || limitReached,
    minLength
  )

  // Results of a previous search must not be offered for the current text:
  // they are kept while the next search is running, and when it fails.
  const searched =
    query.length > 0 && query.length >= minLength && query === debouncedQuery
  const upToDate = searched && !isFetching && !isError

  let status: string | undefined
  if (searched && isFetching) status = t('suggestions.loading.string')
  else if (searched && isError) status = t('suggestions.error.string')

  const autocomplete = useMemo(
    () => ({
      suggestions: upToDate ? uniqueByEmail(suggestions) : [],
      listLabel: t('aria.suggestions.string'),
      status,
    }),
    [upToDate, suggestions, status, t]
  )

  return (
    <TaggedEmailInput
      {...props}
      autocomplete={autocomplete}
      translationNamespace="US_MAIL_FORWARD"
      testId="forward-email-input"
    />
  )
}

export default ForwardEmailInput
