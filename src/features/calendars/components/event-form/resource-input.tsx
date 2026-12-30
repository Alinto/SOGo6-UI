'use client'

import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import type { ContactSuggestion } from '@/features/address_books/address-books-api-types'
import { useSearchGabAutocompleteQuery } from '@/features/address_books/store/address-books-api'
import { useAnnounceRemoved } from '@/hooks/use-announce-removed'
import { useAnnounceSuggestions } from '@/hooks/use-announce-suggestions'
import { useListFocus } from '@/hooks/use-list-focus'
import { cn, tagDismissButtonClassName } from '@/lib/utils'
import { skipToken } from '@reduxjs/toolkit/query'
import { DoorOpen, Loader2, Plus, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import type { CalendarResource, EventAttendee } from '../../calendars-types'

const RESOURCE_LISTBOX_ID = 'resource-suggestions'
/** Characters typed before the resources are searched, as the autocompletion. */
const MIN_SEARCH_LENGTH = 2

/** A resource suggestion of the directory autocompletion, null without an address to invite. */
function toCalendarResource(
  suggestion: ContactSuggestion
): CalendarResource | null {
  if (!suggestion.email) return null
  return {
    uid: suggestion.contactKey ?? suggestion.email,
    name: suggestion.name ?? '',
    email: suggestion.email,
    description: suggestion.resource?.description,
    kind: suggestion.resource?.kind,
    max_bookings: suggestion.resource?.maxBookings,
  }
}

interface ResourceInputProps {
  /** Resources invited to the event (attendees with cutype 'resource'). */
  value: EventAttendee[]
  onChange: (resources: EventAttendee[]) => void
  className?: string
  disabled?: boolean
}

function ResourceBookingLimit({ maxBookings }: { maxBookings?: number }) {
  const t = useTranslations('CALENDARS')
  if (maxBookings === undefined) return null
  return (
    <span className="text-muted-foreground shrink-0 text-[10px]">
      {maxBookings === 0
        ? t('eventForm.resources.unlimited.string')
        : maxBookings < 0
          ? t('eventForm.resources.single_forceable.string')
          : t('eventForm.resources.max_bookings.string', {
              count: maxBookings,
            })}
    </span>
  )
}

/**
 * Picks the resources (rooms, equipment...) of an event among those of the
 * domain's user sources. They are invited as attendees: the server books them
 * (accepted when free) and never mails them.
 */
function ResourceInput({
  value,
  onChange,
  className,
  disabled,
}: ResourceInputProps) {
  const t = useTranslations('CALENDARS')

  const [inputValue, setInputValue] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [highlighted, setHighlighted] = useState(0)

  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(inputValue.trim()), 300)
    return () => clearTimeout(timer)
  }, [inputValue])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const searchTooShort = debouncedQ.length < MIN_SEARCH_LENGTH
  const { data: found = [], isFetching } = useSearchGabAutocompleteQuery(
    isOpen && !searchTooShort ? { q: debouncedQ, type: 'resource' } : skipToken
  )

  const suggestions = useMemo(
    () =>
      found
        .map(toCalendarResource)
        .filter(
          (resource): resource is CalendarResource =>
            resource !== null &&
            !value.some(
              (r) => r.email.toLowerCase() === resource.email.toLowerCase()
            )
        ),
    [found, value]
  )

  const effectiveHighlight =
    suggestions.length === 0 ? 0 : Math.min(highlighted, suggestions.length - 1)

  const announceAdded = useAnnounceSuggestions({
    query: searchTooShort ? '' : debouncedQ,
    count: suggestions.length,
    isReady: isOpen && !isFetching,
  })

  const addResource = useCallback(
    (resource: CalendarResource) => {
      onChange([
        ...value,
        {
          email: resource.email,
          name: resource.name || resource.email,
          cutype: 'resource',
        },
      ])
      announceAdded(resource.name || resource.email)
      setInputValue('')
      setDebouncedQ('')
      setHighlighted(0)
      inputRef.current?.focus()
    },
    [value, onChange, announceAdded]
  )

  const announceRemoved = useAnnounceRemoved()
  const listRef = useListFocus<HTMLDivElement>({ fallbackRef: inputRef })

  const handleRemove = useCallback(
    (email: string) => {
      const removed = value.find((r) => r.email === email)
      announceRemoved(removed?.name || email)
      onChange(value.filter((r) => r.email !== email))
    },
    [value, onChange, announceRemoved]
  )

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setIsOpen(true)
        setHighlighted((h) => Math.min(h + 1, suggestions.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setHighlighted((h) => Math.max(h - 1, 0))
      } else if (e.key === 'Escape') {
        setIsOpen(false)
      } else if (e.key === 'Enter') {
        // Never submit the event form from this field.
        e.preventDefault()
        const resource = isOpen ? suggestions[effectiveHighlight] : undefined
        if (resource) addResource(resource)
      }
    },
    [suggestions, isOpen, effectiveHighlight, addResource]
  )

  const showList = isOpen && !disabled

  return (
    <div ref={containerRef} className={cn('flex flex-col gap-2', className)}>
      {value.length > 0 && (
        <div ref={listRef} className="flex flex-wrap gap-1.5">
          {value.map((resource) => (
            <Badge
              key={resource.email}
              data-focus-item={resource.email}
              variant="secondary"
              className="flex items-center gap-1.5 pr-1 pl-2"
            >
              <DoorOpen className="h-3 w-3 shrink-0" aria-hidden />
              <span className="max-w-[160px] truncate text-xs">
                {resource.name || resource.email}
              </span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(resource.email)}
                  className={tagDismissButtonClassName(
                    'ml-0.5 rounded-sm opacity-60 hover:opacity-100 focus-visible:ring-2'
                  )}
                  aria-label={t('eventForm.resources.remove.string', {
                    name: resource.name || resource.email,
                  })}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </Badge>
          ))}
        </div>
      )}

      {!disabled && (
        <div className="relative">
          <div className="relative flex items-center">
            {isFetching ? (
              <Loader2
                className="text-muted-foreground absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 animate-spin"
                aria-hidden
              />
            ) : (
              <DoorOpen
                className="text-muted-foreground absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2"
                aria-hidden
              />
            )}
            <Input
              ref={inputRef}
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value)
                setHighlighted(0)
                setIsOpen(true)
              }}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsOpen(true)}
              placeholder={t('eventForm.resources.search_placeholder.string')}
              aria-label={t('eventForm.resources.search_placeholder.string')}
              className="pl-8"
              autoComplete="off"
              role="combobox"
              aria-expanded={showList}
              aria-autocomplete="list"
              aria-controls={showList ? RESOURCE_LISTBOX_ID : undefined}
              aria-activedescendant={
                showList && suggestions.length > 0
                  ? `${RESOURCE_LISTBOX_ID}-option-${effectiveHighlight}`
                  : undefined
              }
            />
          </div>

          {showList && (
            <div
              id={RESOURCE_LISTBOX_ID}
              className="border-border bg-popover absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border shadow-lg"
              role="listbox"
              aria-label={t('eventForm.resources.title.string')}
            >
              {suggestions.map((resource, idx) => (
                <button
                  key={resource.email}
                  id={`${RESOURCE_LISTBOX_ID}-option-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={idx === effectiveHighlight}
                  onMouseEnter={() => setHighlighted(idx)}
                  tabIndex={-1}
                  // Keeps the focus in the field.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    addResource(resource)
                  }}
                  className={cn(
                    'text-foreground flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left transition-colors',
                    idx === effectiveHighlight
                      ? 'bg-muted'
                      : 'hover:bg-muted/70'
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {resource.name || resource.email}
                    </p>
                    {(resource.description || resource.kind) && (
                      <p className="text-muted-foreground truncate text-xs">
                        {[resource.kind, resource.description]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                  <ResourceBookingLimit maxBookings={resource.max_bookings} />
                  <Plus className="text-muted-foreground h-3.5 w-3.5 shrink-0 opacity-80" />
                </button>
              ))}
              {!isFetching && suggestions.length === 0 && (
                <p className="text-muted-foreground px-3 py-2 text-sm">
                  {searchTooShort
                    ? t('eventForm.resources.search_hint.string', {
                        minLength: MIN_SEARCH_LENGTH,
                      })
                    : t('eventForm.resources.no_results.string')}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default memo(ResourceInput)
