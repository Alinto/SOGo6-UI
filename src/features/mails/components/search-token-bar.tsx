'use client'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import {
  memo,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react'
import { useQueryTokenKeyNames } from '../hooks/use-query-token-key-names'
import {
  QUERY_TOKEN_KEYS,
  queryTokenAcceptsValue,
  type QueryTokenKey,
} from '../utils/mail-search-form'
import {
  chipQueryValue,
  joinSearchQuery,
  splitSearchQuery,
  takeTypedChips,
  takeTypedKey,
  type SearchQueryChip,
  type SearchQueryParts,
} from '../utils/search-query-chips'

/**
 * Length from which a chip value is shown whole on hover: about where it
 * reaches the widest a value grows (`max-w-[20ch]`), past which it scrolls
 * inside its chip and ends with an ellipsis.
 */
const CHIP_VALUE_TITLE_LENGTH = 20

/** Keys whose values are often several words: a space goes on with them. */
const MULTI_WORD_KEYS: readonly QueryTokenKey[] = ['subject', 'in']

/** Whether a value starts with a quote that is not closed yet. */
const hasOpenQuote = (value: string) => /^"[^"]*$/.test(value)
const hasClosedQuotes = (value: string) => /^"[^"]*"$/.test(value.trim())

interface SearchTokenBarProps {
  /** Query text of the bar (`from:alice label:Work invoice`). */
  value: string
  onChange: (value: string) => void
  /** Enter in the bar: run the search. */
  onSubmit: () => void
  placeholder?: string
  /** The free text input, focused by the search shortcut. */
  inputRef?: RefObject<HTMLInputElement | null>
  /**
   * Focus on mount: the end of the last chip, to keep typing a criterion
   * started in the simple bar (`to:j` → chip "Recipient : j|").
   */
  autoFocusLastChip?: boolean
  /**
   * Color of the label a `label:` value names (undefined when unknown): its
   * chip takes that color, as the label badges of the mails.
   */
  labelColor?: (value: string) => string | undefined
  /**
   * The user's labels as written in the bar: a space typed in a `label:`
   * value that starts one of them with a space (`To` of `To Do`) stays in the
   * value instead of ending it.
   */
  labelTexts?: string[]
  className?: string
}

/**
 * The advanced search bar: each recognized `key:value` criterion is a chip
 * "Key : value", whose key can be switched among the known keys and whose
 * value is edited in place; the free text is typed after the chips, and a
 * `key:value` followed by a space turns into a chip. A space ends a value,
 * except in a subject, a folder, a label name or an open quote; Tab always
 * goes from the last value to the free text. The bar still reads and
 * writes the query text, so the search is parsed as before.
 */
function SearchTokenBar({
  value,
  onChange,
  onSubmit,
  placeholder,
  inputRef,
  autoFocusLastChip = false,
  labelColor,
  labelTexts = [],
  className,
}: SearchTokenBarProps) {
  const t = useTranslations('MAILS_COMMONS')
  const keyLabels = useQueryTokenKeyNames()

  // Chips and free text, re-split only when the query changes from outside
  // (a new search, the sidebar labels…): the text being typed keeps its
  // spaces and a chip being edited stays even while empty.
  const [parts, setParts] = useState<SearchQueryParts>(() => {
    const split = splitSearchQuery(value)
    // Opened from the simple bar on a typed `Label:`: a chip for its value.
    const typedKey = autoFocusLastChip
      ? takeTypedKey(split.text, keyLabels)
      : null
    return typedKey
      ? {
          chips: [...split.chips, { key: typedKey.key, value: '' }],
          text: typedKey.text,
        }
      : split
  })
  const [syncedValue, setSyncedValue] = useState(value)
  if (value !== syncedValue) {
    setSyncedValue(value)
    setParts(splitSearchQuery(value))
  }

  const textInputRef = useRef<HTMLInputElement | null>(null)
  const chipInputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (!autoFocusLastChip) return
    // The query of a typed `Label:` turned into a chip, without it.
    const joined = joinSearchQuery(parts)
    if (joined !== value) {
      setSyncedValue(joined)
      onChange(joined)
    }
    const last = chipInputRefs.current.at(-1)
    if (!last) {
      textInputRef.current?.focus()
      return
    }
    last.focus()
    last.setSelectionRange(last.value.length, last.value.length)
    // Only once, when the bar replaces the simple input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // One line while the bar is not in use; in use (focus in it, or a key
  // menu open), the chips wrap and the bar grows to show them all.
  const [focused, setFocused] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  // A key menu closed by a click elsewhere leaves the bar: the focus does
  // not go back to its key.
  const menuLeftRef = useRef(false)
  const expanded = focused || menuOpen

  const update = (next: SearchQueryParts) => {
    const nextValue = joinSearchQuery(next)
    setParts(next)
    setSyncedValue(nextValue)
    if (nextValue !== value) onChange(nextValue)
  }

  const updateChip = (index: number, patch: Partial<SearchQueryChip>) => {
    update({
      ...parts,
      chips: parts.chips.map((chip, i) =>
        i === index ? { ...chip, ...patch } : chip
      ),
    })
  }

  const removeChip = (index: number, focus: 'previous' | 'text' = 'text') => {
    update({ ...parts, chips: parts.chips.filter((_, i) => i !== index) })
    const previous = chipInputRefs.current[index - 1]
    if (focus === 'previous' && previous) previous.focus()
    else textInputRef.current?.focus()
  }

  // Whether a space goes on with the value instead of ending it: in an open
  // quote, a subject or a folder, or a `label:` value that starts, with that
  // space, one of the user's labels (`To ` of `To Do`).
  const spaceContinues = ({ key, value: typed }: SearchQueryChip) => {
    if (typed === '' || hasClosedQuotes(typed)) return false
    if (hasOpenQuote(typed) || MULTI_WORD_KEYS.includes(key)) return true
    return (
      key === 'label' &&
      labelTexts.some((text) =>
        text.toLowerCase().startsWith(`${typed.toLowerCase()} `)
      )
    )
  }

  // Chip whose value gets the focus once rendered (a label typed on).
  const focusChipRef = useRef<number | null>(null)
  useEffect(() => {
    const index = focusChipRef.current
    if (index === null) return
    focusChipRef.current = null
    const input = chipInputRefs.current[index]
    input?.focus()
    input?.setSelectionRange(input.value.length, input.value.length)
  }, [parts])

  const handleChipChange = (index: number, typed: string) => {
    const { key } = parts.chips[index]
    // `subject:invoice from:` typed on: the space did not end the subject,
    // but the next key does, and gets its own chip.
    const next =
      MULTI_WORD_KEYS.includes(key) && !typed.startsWith('"')
        ? takeTypedKey(typed, keyLabels)
        : null
    if (!next?.text.trim()) {
      updateChip(index, { value: typed })
      return
    }
    focusChipRef.current = index + 1
    update({
      ...parts,
      chips: [
        ...parts.chips.slice(0, index),
        { key, value: next.text.trim() },
        { key: next.key, value: '' },
        ...parts.chips.slice(index + 1),
      ],
    })
  }

  const handleTextChange = (text: string) => {
    // `Label:` or `label:` just typed: an empty chip of that key, the value
    // typed in it.
    const typedKey = takeTypedKey(text, keyLabels)
    if (typedKey) {
      const chips = [...parts.chips, { key: typedKey.key, value: '' }]
      focusChipRef.current = chips.length - 1
      update({ chips, text: typedKey.text })
      return
    }
    const typed = takeTypedChips(text)
    const last = typed.chips.at(-1)
    // `label:To ` just typed: the chip keeps the space and the focus goes
    // into it, to type the rest of `To Do`.
    const lastTyped =
      last &&
      text
        .trimEnd()
        .toLowerCase()
        .endsWith(`${last.key}:${last.value}`.toLowerCase())
    if (last && lastTyped && spaceContinues(last)) {
      const chips = [
        ...parts.chips,
        ...typed.chips.slice(0, -1),
        { ...last, value: `${last.value} ` },
      ]
      focusChipRef.current = chips.length - 1
      update({ chips, text: typed.text })
      return
    }
    update({ chips: [...parts.chips, ...typed.chips], text: typed.text })
  }

  const handleTextKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      onSubmit()
    } else if (
      event.key === 'Backspace' &&
      parts.text === '' &&
      parts.chips.length > 0
    ) {
      // Back into the last chip, to edit or remove it.
      event.preventDefault()
      chipInputRefs.current[parts.chips.length - 1]?.focus()
    }
  }

  const handleChipKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    index: number
  ) => {
    const input = event.currentTarget
    const atEnd =
      input.selectionStart === input.value.length &&
      input.selectionEnd === input.value.length
    if (event.key === 'Enter') {
      event.preventDefault()
      onSubmit()
    } else if (event.key === ' ' && input.value === '') {
      // `Label: tutu`: the space after the colon is not part of the value.
      event.preventDefault()
    } else if (event.key === 'Backspace' && parts.chips[index].value === '') {
      event.preventDefault()
      removeChip(index, 'previous')
    } else if (
      event.key === 'Tab' &&
      !event.shiftKey &&
      index === parts.chips.length - 1
    ) {
      // Straight to the free text; Shift+Tab from there reaches the remove
      // button this skips.
      event.preventDefault()
      textInputRef.current?.focus()
    } else if (
      event.key === ' ' &&
      atEnd &&
      input.value !== '' &&
      !spaceContinues(parts.chips[index])
    ) {
      // A space ends the value, as in the query text: on to the free text
      // (unless it goes on with the value, see `spaceContinues`).
      event.preventDefault()
      textInputRef.current?.focus()
    }
  }

  return (
    <div
      data-testid="search-token-bar"
      data-query={value}
      data-expanded={expanded || undefined}
      className={cn(
        'flex min-w-0 flex-1 items-center gap-1',
        expanded ? 'flex-wrap py-px' : 'overflow-hidden',
        className
      )}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
          return
        }
        setFocused(false)
        // Back to the first chips on one line.
        event.currentTarget.scrollLeft = 0
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) textInputRef.current?.focus()
      }}
    >
      {parts.chips.map((chip, index) => {
        const keyLabel = keyLabels[chip.key]
        const color =
          chip.key === 'label'
            ? labelColor?.(chipQueryValue(chip.value))
            : undefined
        // Only the keys this value fits (no date key for a word), and the
        // chip's own key even when its value does not fit it.
        const keyOptions = QUERY_TOKEN_KEYS.filter(
          (key) => key === chip.key || queryTokenAcceptsValue(key, chip.value)
        )
        return (
          <span
            key={index}
            data-testid="search-token-chip"
            className={cn(
              'text-foreground inline-flex h-7 shrink-0 items-center gap-1 rounded-full pr-1 pl-2.5 text-sm',
              !color && 'bg-primary/10'
            )}
            style={
              color
                ? {
                    backgroundColor: `color-mix(in srgb, ${color} 20%, hsl(var(--card)))`,
                  }
                : undefined
            }
          >
            {color && (
              <span
                data-testid="search-token-chip-color"
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: color }}
                aria-hidden="true"
              />
            )}
            <DropdownMenu
              onOpenChange={(open) => {
                setMenuOpen(open)
                if (open) menuLeftRef.current = false
              }}
            >
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="hover:text-primary after:text-muted-foreground rounded-sm after:content-[':']"
                  aria-label={t('search.token.change_key.string', {
                    key: keyLabel,
                  })}
                >
                  {keyLabel}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="max-h-72"
                onInteractOutside={() => {
                  menuLeftRef.current = true
                }}
                onCloseAutoFocus={(event) => {
                  // Back to the value of the chip, not its key; nowhere
                  // when the menu was left by a click elsewhere.
                  event.preventDefault()
                  if (!menuLeftRef.current) {
                    chipInputRefs.current[index]?.focus()
                  }
                }}
              >
                <DropdownMenuRadioGroup
                  value={chip.key}
                  onValueChange={(key) => {
                    updateChip(index, { key: key as QueryTokenKey })
                  }}
                >
                  {keyOptions.map((key) => (
                    <DropdownMenuRadioItem key={key} value={key}>
                      {keyLabels[key]}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            {/* The value is as wide as its text: an invisible copy sizes the
                grid cell the input fills (the ":" of the key is drawn by CSS).
                The copy alone has room on the right (`pr-1`) for the slant of the
                last italic letter: an input cuts its text before its own padding. */}
            <span className="inline-grid max-w-[20ch] min-w-[1ch] font-semibold italic">
              <span
                aria-hidden="true"
                className="invisible col-start-1 row-start-1 overflow-hidden pr-1 whitespace-pre"
              >
                {chip.value}
              </span>
              <input
                ref={(element) => {
                  chipInputRefs.current[index] = element
                }}
                value={chip.value}
                onChange={(event) =>
                  handleChipChange(index, event.target.value)
                }
                onKeyDown={(event) => handleChipKeyDown(event, index)}
                aria-label={t('search.token.value.string', { key: keyLabel })}
                size={1}
                title={
                  chip.value.length >= CHIP_VALUE_TITLE_LENGTH
                    ? chip.value
                    : undefined
                }
                className="col-start-1 row-start-1 w-full min-w-0 bg-transparent text-ellipsis outline-none"
              />
            </span>
            <button
              type="button"
              onClick={() => removeChip(index)}
              className="hover:bg-primary/20 text-muted-foreground hover:text-foreground rounded-full p-0.5"
              aria-label={t('search.token.remove.string', {
                key: keyLabel,
                value: chip.value,
              })}
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        )
      })}
      <input
        ref={(element) => {
          textInputRef.current = element
          if (inputRef) inputRef.current = element
        }}
        value={parts.text}
        onChange={(event) => handleTextChange(event.target.value)}
        onKeyDown={handleTextKeyDown}
        placeholder={parts.chips.length === 0 ? placeholder : undefined}
        aria-label={t('search.token.text.string')}
        aria-keyshortcuts="/"
        className="placeholder:text-muted-foreground h-8 min-w-24 flex-1 bg-transparent text-sm outline-none"
      />
    </div>
  )
}

export default memo(SearchTokenBar)
