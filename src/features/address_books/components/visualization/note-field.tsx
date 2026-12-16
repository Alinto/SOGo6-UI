import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import { useUpdateVCardMutation } from '../../store/address-books-api'
import { getContactApiErrorMessageKey } from '../../utils/map-contact-api-error'

interface NoteFieldProps {
  note?: string
  contactId: string
  bookId: string
  readOnly?: boolean
}

/**
 * Edited in place and saved on blur, like a task description: no edit mode,
 * no buttons. Escape puts back the saved note.
 */
export function NoteField({
  note = '',
  contactId,
  bookId,
  readOnly = false,
}: NoteFieldProps) {
  const [value, setValue] = useState(note)
  const [submitError, setSubmitError] = useState<string | null>(null)
  // Escape blurs the field right after reverting: that blur must not save.
  const discardingRef = useRef(false)
  const [updateVCard, { isLoading }] = useUpdateVCardMutation()
  const t = useTranslations('CONTACT_FORM')
  const tErrors = useTranslations('ADDRESS_BOOKS_ERRORS')

  // Another contact, or the server copy changed: show it (state adjusted
  // during render, not in an effect).
  const serverValue = `${contactId}\u0000${note}`
  const [syncedValue, setSyncedValue] = useState(serverValue)
  if (serverValue !== syncedValue) {
    setSyncedValue(serverValue)
    setValue(note)
    setSubmitError(null)
  }

  if (readOnly) {
    return note ? (
      <p className="text-foreground px-2 text-sm break-words whitespace-pre-wrap">
        {note}
      </p>
    ) : (
      <p className="text-muted-foreground px-2 text-sm">
        {t('no_notes.string')}
      </p>
    )
  }

  const commit = async () => {
    if (discardingRef.current) {
      discardingRef.current = false
      return
    }
    const next = value.trim()
    if (next === note.trim()) return
    setSubmitError(null)
    try {
      await updateVCard({ id: contactId, book_id: bookId, note: next }).unwrap()
    } catch (error) {
      setSubmitError(
        tErrors(getContactApiErrorMessageKey(error, 'contact_form'))
      )
    }
  }

  return (
    <div className="space-y-1.5">
      <Textarea
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            discardingRef.current = true
            setValue(note)
            setSubmitError(null)
            event.currentTarget.blur()
          }
        }}
        placeholder={t('note_placeholder.string')}
        aria-label={t('notes.string')}
        aria-invalid={submitError ? true : undefined}
        aria-busy={isLoading || undefined}
        className={cn(
          'bg-muted/40 field-sizing-content min-h-20 resize-none border-0 shadow-none focus-visible:ring-1',
          isLoading && 'opacity-70'
        )}
        data-testid="contact-note"
      />
      {submitError && (
        <p className="text-destructive text-sm" role="alert">
          {submitError}
        </p>
      )}
    </div>
  )
}
