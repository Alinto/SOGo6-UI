'use client'

import { Input } from '@/components/ui/input'
import Tag from '@/components/ui/tag'
import { cn } from '@/lib/utils'
import { extractEmails, isValidEmail } from '@/lib/validations'
import { useTranslations } from 'next-intl'
import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import { FieldErrors } from 'react-hook-form'
import EmailSuggestionList, {
  getSuggestionOptionId,
  type EmailSuggestion,
} from './email-suggestion-list'

const NO_SUGGESTIONS: EmailSuggestion[] = []

interface TaggedEmailInputProps {
  translationNamespace: string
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
  testId?: string
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
  // Offers addresses while typing. Any other valid address can still be added.
  autocomplete?: {
    suggestions: EmailSuggestion[]
    listLabel: string
    // Shown in place of the list, e.g. while searching or after a failure.
    status?: string
  }
}

function TaggedEmailInput({
  translationNamespace,
  tags,
  remove,
  handleAdd,
  errors,
  name,
  maxTags = 10,
  disabled = false,
  value: propValue,
  onChange: propOnChange,
  placeholder,
  testId = 'tagged-email-input',
  autocomplete,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
}: TaggedEmailInputProps) {
  const t = useTranslations(translationNamespace)
  const [pendingValue, setPendingValue] = useState((propValue as string) || '')
  const [showBlurHint, setShowBlurHint] = useState(false)
  const [showInvalidError, setShowInvalidError] = useState(false)
  const [highlightedTag, setHighlightedTag] = useState<number | null>(null)
  const [selectedForDeletion, setSelectedForDeletion] = useState<number | null>(
    null
  )
  const [newTagIds, setNewTagIds] = useState<Set<string>>(new Set())
  const [listOpen, setListOpen] = useState(false)
  const [focused, setFocused] = useState(false)
  // Tied to the text it was picked for, so it resets when the text changes.
  const [active, setActive] = useState({ text: '', index: -1 })
  const listId = useId()
  const baseId = useId()
  const pastingRef = useRef(false)
  const prevTagsLengthRef = useRef(tags.length)

  const errorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const blurHintTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const errorTimeout = errorTimeoutRef.current
    const blurHintTimeout = blurHintTimeoutRef.current
    const highlightTimeout = highlightTimeoutRef.current
    return () => {
      if (errorTimeout) clearTimeout(errorTimeout)
      if (blurHintTimeout) clearTimeout(blurHintTimeout)
      if (highlightTimeout) clearTimeout(highlightTimeout)
    }
  }, [])

  const syncedValue = (propValue as string) || ''
  useEffect(() => {
    if (syncedValue !== pendingValue) {
      setPendingValue(syncedValue)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncedValue])

  const isDuplicate = useCallback(
    (email: string): number | null => {
      const normalizedEmail = email.toLowerCase().trim()
      const index = tags.findIndex(
        (tag) => tag.value.toLowerCase().trim() === normalizedEmail
      )
      return index >= 0 ? index : null
    },
    [tags]
  )

  const setTemporaryError = useCallback(
    (
      setter: React.Dispatch<React.SetStateAction<boolean>>,
      timeoutRef: React.RefObject<ReturnType<typeof setTimeout> | null>,
      duration = 3000
    ) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      setter(true)
      timeoutRef.current = setTimeout(() => {
        setter(false)
        timeoutRef.current = null
      }, duration)
    },
    []
  )

  const addEmail = useCallback(
    (email: string): boolean => {
      const trimmedEmail = email.trim()
      if (!trimmedEmail) return false

      if (!isValidEmail(trimmedEmail)) {
        setTemporaryError(setShowInvalidError, errorTimeoutRef)
        return false
      }

      const duplicateIndex = isDuplicate(trimmedEmail)
      if (duplicateIndex !== null) {
        if (highlightTimeoutRef.current) {
          clearTimeout(highlightTimeoutRef.current)
        }
        setHighlightedTag(duplicateIndex)
        highlightTimeoutRef.current = setTimeout(
          () => setHighlightedTag(null),
          2000
        )
        return false
      }

      if (tags.length >= maxTags) {
        return false
      }

      if (handleAdd(trimmedEmail) === false) return false

      setShowInvalidError(false)
      setShowBlurHint(false)
      setPendingValue('')
      return true
    },
    [isDuplicate, tags.length, maxTags, handleAdd, setTemporaryError]
  )

  const suggestions = useMemo(
    () =>
      autocomplete?.suggestions.filter(
        ({ email }) => isDuplicate(email) === null
      ) ?? NO_SUGGESTIONS,
    [autocomplete, isDuplicate]
  )
  const canSuggest = listOpen && !disabled && tags.length < maxTags
  const showList = canSuggest && suggestions.length > 0
  const status = canSuggest && !showList ? autocomplete?.status : undefined
  const activeIndex =
    showList &&
    active.text === pendingValue &&
    active.index < suggestions.length
      ? active.index
      : -1

  const setActiveIndex = useCallback(
    (index: number) => setActive({ text: pendingValue, index }),
    [pendingValue]
  )

  const pickOption = useCallback(
    (index: number) => {
      const suggestion = suggestions[index]
      if (suggestion) addEmail(suggestion.email)
      setListOpen(false)
    },
    [addEmail, suggestions]
  )

  const memoizedRemove = useCallback(
    (index: number) => {
      if (!disabled) remove(index)
    },
    [remove, disabled]
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (disabled) return

      const input = e.currentTarget
      const value = input.value

      if (e.key === 'Backspace' && !value && tags.length > 0) {
        e.preventDefault()
        const lastIndex = tags.length - 1

        if (selectedForDeletion === lastIndex) {
          memoizedRemove(lastIndex)
          setSelectedForDeletion(null)
        } else {
          setSelectedForDeletion(lastIndex)
        }
        return
      }

      if (selectedForDeletion !== null && e.key !== 'Backspace') {
        setSelectedForDeletion(null)
      }

      if (autocomplete && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault()
        if (!showList) {
          setListOpen(true)
        } else if (e.key === 'ArrowDown') {
          setActiveIndex((activeIndex + 1) % suggestions.length)
        } else {
          setActiveIndex(
            activeIndex <= 0 ? suggestions.length - 1 : activeIndex - 1
          )
        }
        return
      }

      if (e.key === 'Escape' && (showList || status)) {
        e.preventDefault()
        e.stopPropagation()
        setListOpen(false)
        return
      }

      const isTab = e.key === 'Tab' && !e.shiftKey

      if ((e.key === 'Enter' || isTab) && activeIndex >= 0) {
        e.preventDefault()
        e.stopPropagation()
        pickOption(activeIndex)
        return
      }

      if (e.key === 'Enter') {
        e.preventDefault()
        e.stopPropagation()

        if (value.length) {
          addEmail(value)
        }
        return
      }

      if ((e.key === ',' || e.key === ';') && value.length) {
        e.preventDefault()
        e.stopPropagation()

        // On keydown, the separator is not in the value yet.
        addEmail(value)
        return
      }

      // When nothing can be added, Tab leaves the input (no keyboard trap).
      if (isTab && isValidEmail(value.trim()) && addEmail(value)) {
        e.preventDefault()
        e.stopPropagation()
      }
    },
    [
      disabled,
      tags.length,
      selectedForDeletion,
      memoizedRemove,
      addEmail,
      autocomplete,
      showList,
      status,
      activeIndex,
      suggestions.length,
      setActiveIndex,
      pickOption,
    ]
  )

  const changeValue = useCallback(
    (value: string) => {
      setPendingValue(value)
      propOnChange?.(value)
      setListOpen(value !== '')
      setShowBlurHint(false)
      setShowInvalidError(false)
      setSelectedForDeletion(null)
    },
    [propOnChange]
  )

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      if (disabled) return

      const emails = extractEmails(e.clipboardData.getData('text'))

      // The browser pastes a single email itself: it keeps the typed text.
      if (emails.length === 1) {
        pastingRef.current = true
        return
      }

      e.preventDefault()

      if (emails.length > 1) {
        // tags does not update during the loop, so track additions locally
        const rejected: string[] = []
        const added = new Set<string>()
        emails.forEach((email) => {
          if (isValidEmail(email)) {
            const normalizedEmail = email.toLowerCase().trim()
            if (added.has(normalizedEmail)) return
            const duplicateIndex = isDuplicate(email)
            if (duplicateIndex === null) {
              if (tags.length + added.size >= maxTags) {
                rejected.push(email)
              } else if (handleAdd(email) === false) {
                rejected.push(email)
              } else {
                added.add(normalizedEmail)
              }
            } else {
              if (highlightTimeoutRef.current) {
                clearTimeout(highlightTimeoutRef.current)
              }
              setHighlightedTag(duplicateIndex)
              highlightTimeoutRef.current = setTimeout(
                () => setHighlightedTag(null),
                2000
              )
            }
          }
        })
        // Keeps the typed text, unless it is an address that was just added.
        const typed = e.currentTarget.value.trim()
        const keepTyped = typed && !added.has(typed.toLowerCase())
        changeValue([...(keepTyped ? [typed] : []), ...rejected].join(', '))
      }
    },
    [disabled, isDuplicate, tags.length, maxTags, handleAdd, changeValue]
  )

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      setFocused(false)
      if (disabled) return

      setSelectedForDeletion(null)
      setListOpen(false)
      const value = e.currentTarget.value.trim()
      if (value && isValidEmail(value)) {
        addEmail(value)
      } else if (value && !isValidEmail(value)) {
        setTemporaryError(setShowBlurHint, blurHintTimeoutRef)
      }
    },
    [disabled, addEmail, setTemporaryError]
  )

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.currentTarget.value
      // Drops the separators around a pasted email.
      changeValue(
        pastingRef.current ? value.replace(/^[\s,;]+|[\s,;]+$/g, '') : value
      )
      pastingRef.current = false
    },
    [changeValue]
  )

  useEffect(() => {
    if (tags.length > prevTagsLengthRef.current) {
      const newTag = tags[tags.length - 1]
      if (newTag) {
        setTimeout(() => {
          setNewTagIds((prev) => new Set([...prev, newTag.id]))
          setTimeout(() => {
            setNewTagIds((prev) => {
              const next = new Set(prev)
              next.delete(newTag.id)
              return next
            })
          }, 2000)
        }, 0)
      }
    }
    prevTagsLengthRef.current = tags.length
  }, [tags])

  const describedBy = [
    ariaDescribedBy,
    showInvalidError ? `${baseId}-invalid` : null,
    showBlurHint ? `${baseId}-hint` : null,
    tags.length >= maxTags ? `${baseId}-limit` : null,
    highlightedTag !== null ? `${baseId}-duplicate` : null,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="space-y-2" data-testid={testId}>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {t('aria.tags_count.string', { count: tags.length, max: maxTags })}
      </span>

      <div className="relative">
        <div
          className="input-with-tag flex flex-wrap items-center gap-2 rounded-md border border-gray-300 px-2 py-2"
          role="group"
          aria-label={t('aria.email_input_group.string')}
          data-tags-count={tags.length}
          data-max-reached={tags.length >= maxTags}
        >
          <div role="list" className="contents">
            {tags.map((tag, i) => (
              <Tag
                key={tag.id}
                value={tag.value}
                icon={'trash-2'}
                action={() => memoizedRemove(i)}
                aria-label={t('aria.remove_email.string', { email: tag.value })}
                data-testid={`email-tag-${i}`}
                className={cn(
                  highlightedTag === i &&
                    'animate-shake border-destructive ring-destructive/20 border-2 ring-2',
                  newTagIds.has(tag.id) &&
                    'animate-fade-in bg-primary/10 ring-primary/30 ring-2',
                  selectedForDeletion === i &&
                    'ring-destructive/50 bg-destructive/10 ring-2'
                )}
              />
            ))}
          </div>
          <div className="min-w-48 flex-1">
            <Input
              id={id}
              aria-label={ariaLabel}
              type="email"
              autoComplete={autocomplete ? 'off' : 'email'}
              {...(autocomplete && {
                role: 'combobox',
                'aria-autocomplete': 'list' as const,
                'aria-expanded': showList,
                'aria-controls': showList ? listId : undefined,
                'aria-activedescendant':
                  activeIndex >= 0
                    ? getSuggestionOptionId(listId, activeIndex)
                    : undefined,
              })}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              onFocus={() => setFocused(true)}
              onBlur={handleBlur}
              onChange={handleChange}
              value={pendingValue}
              disabled={disabled}
              placeholder={placeholder}
              // Text being typed is not an error yet.
              aria-invalid={
                showInvalidError ||
                (!focused && (!!errors?.[name] || ariaInvalid === true))
              }
              aria-describedby={describedBy || undefined}
              data-testid="email-input-field"
              className="border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </div>
        </div>
        {autocomplete && showList && (
          <EmailSuggestionList
            id={listId}
            label={autocomplete.listLabel}
            suggestions={suggestions}
            activeIndex={activeIndex}
            onPick={pickOption}
          />
        )}
        {status && (
          <div
            aria-hidden="true"
            className="border-border bg-popover text-muted-foreground absolute top-full z-50 mt-1 w-full rounded-lg border px-3 py-2 text-sm shadow-lg"
          >
            {status}
          </div>
        )}
        {/* Always rendered: screen readers only announce changes. */}
        {autocomplete && (
          <span role="status" className="sr-only">
            {status}
          </span>
        )}
      </div>

      {showInvalidError && (
        <p
          id={`${baseId}-invalid`}
          role="alert"
          className="text-destructive text-xs"
        >
          {t('errors.email.invalid.string')}
        </p>
      )}
      {showBlurHint && !showInvalidError && (
        <p id={`${baseId}-hint`} className="text-muted-foreground text-xs">
          {t('hints.blur.string')}
        </p>
      )}
      {tags.length >= maxTags && (
        <p
          id={`${baseId}-limit`}
          role="alert"
          className="text-destructive text-xs"
        >
          {t('errors.max_reached.string', { max: maxTags })}
        </p>
      )}
      {highlightedTag !== null && !showInvalidError && (
        <p
          id={`${baseId}-duplicate`}
          role="alert"
          className="text-destructive text-xs"
        >
          {t('errors.email.duplicate.string')}
        </p>
      )}
    </div>
  )
}

export default TaggedEmailInput
