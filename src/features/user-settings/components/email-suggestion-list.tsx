'use client'

import RecipientAvatar from '@/features/address_books/components/recipient-avatar'
import { cn } from '@/lib/utils'
import { useEffect } from 'react'

export type EmailSuggestion = { email: string; name?: string }

type EmailSuggestionListProps = {
  id: string
  label: string
  suggestions: EmailSuggestion[]
  activeIndex: number
  onPick: (index: number) => void
}

export const getSuggestionOptionId = (listId: string, index: number) =>
  `${listId}-option-${index}`

function EmailSuggestionList({
  id,
  label,
  suggestions,
  activeIndex,
  onPick,
}: EmailSuggestionListProps) {
  useEffect(() => {
    if (activeIndex < 0) return
    document
      .getElementById(getSuggestionOptionId(id, activeIndex))
      ?.scrollIntoView?.({ block: 'nearest' })
  }, [activeIndex, id])

  const optionProps = (index: number) => ({
    id: getSuggestionOptionId(id, index),
    role: 'option',
    'aria-selected': activeIndex === index,
    onClick: () => onPick(index),
  })

  const optionClassName = (index: number) =>
    cn(
      'flex cursor-pointer items-center gap-3 px-3 py-2 text-sm',
      // Hovering only highlights: Enter and Tab must not add a hovered contact.
      activeIndex === index ? 'bg-muted-foreground/15' : 'hover:bg-muted'
    )

  return (
    <div
      id={id}
      role="listbox"
      aria-label={label}
      className="border-border bg-popover absolute top-full z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border shadow-lg"
      // Keeps the focus in the input: its blur handler would add the typed text.
      onMouseDown={(event) => event.preventDefault()}
    >
      {suggestions.map(({ email, name }, index) => (
        <div
          key={`${email}:${index}`}
          {...optionProps(index)}
          className={optionClassName(index)}
        >
          <RecipientAvatar email={email} name={name} size="sm" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{name || email}</span>
            {name && (
              <span className="text-muted-foreground truncate text-xs">
                {email}
              </span>
            )}
          </span>
        </div>
      ))}
    </div>
  )
}

export default EmailSuggestionList
