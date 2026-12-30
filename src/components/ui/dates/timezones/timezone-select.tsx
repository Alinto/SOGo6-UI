'use client'

import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { selectTriggerClassName } from '@/components/ui/select'
import { announce } from '@/lib/a11y/announcer'
import { cn } from '@/lib/utils'
import { ChevronDown } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import {
  forwardRef,
  useId,
  useMemo,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react'
import type { ListRowProps } from 'react-virtualized'
import { AutoSizer, List } from 'react-virtualized'
import 'react-virtualized/styles.css'
import type { Timezone, TimezoneSelectProps } from './types'
import { getTimezones } from './utils'

const LIST_HEIGHT = 280
const ROW_HEIGHT = 32
const PAGE_ROWS = Math.floor(LIST_HEIGHT / ROW_HEIGHT)

function filterTimezones(timezones: Timezone[], searchTerm: string) {
  if (!searchTerm.trim()) return timezones
  const lowerSearchTerm = searchTerm.toLowerCase()
  return timezones.filter(
    (tz) =>
      tz.label.toLowerCase().includes(lowerSearchTerm) ||
      tz.value.toLowerCase().includes(lowerSearchTerm)
  )
}

/**
 * Looks like a Select, but built on a Popover: Radix Select keeps the keys for
 * itself, so neither the search field nor the virtualized list could work.
 * The focus stays in the search field, the arrows move the active option.
 */
export const TimezoneSelect = forwardRef<
  HTMLButtonElement,
  TimezoneSelectProps
>(function TimezoneSelect(
  {
    value,
    onValueChange,
    placeholder,
    className,
    disabled = false,
    triggerLabel,
    id,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
  },
  ref
) {
  const t = useTranslations('COMPONENTS.timezone-select')
  const locale = useLocale()
  const listId = useId()
  const popoverId = useId()
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)

  const timezones = useMemo(() => getTimezones(locale), [locale])
  const filteredTimezones = useMemo(
    () => filterTimezones(timezones, searchTerm),
    [timezones, searchTerm]
  )

  const optionId = (index: number) => `${listId}-option-${index}`

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen)
    setSearchTerm('')
    setActiveIndex(
      newOpen ? timezones.findIndex((tz) => tz.value === value) : -1
    )
  }

  const selectTimezone = (timezone: Timezone) => {
    onValueChange?.(timezone.value)
    handleOpenChange(false)
  }

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value
    setSearchTerm(term)
    setActiveIndex(-1)
    const count = filterTimezones(timezones, term).length
    announce(count ? t('results', { count }) : t('empty'))
  }

  const handleSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const last = filteredTimezones.length - 1
    const moves: Record<string, number> = {
      ArrowDown: activeIndex + 1,
      ArrowUp: activeIndex < 0 ? last : activeIndex - 1,
      PageDown: activeIndex + PAGE_ROWS,
      PageUp: activeIndex - PAGE_ROWS,
    }
    if (e.key in moves) {
      e.preventDefault()
      if (last >= 0) {
        setActiveIndex(Math.min(Math.max(moves[e.key], 0), last))
      }
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const active = filteredTimezones[activeIndex]
      if (active) selectTimezone(active)
    }
  }

  const selectedTimezoneLabel = value
    ? (timezones.find((tz) => tz.value === value)?.label ?? value)
    : (placeholder ?? t('placeholder'))

  const rowRenderer = ({ index, key, style }: ListRowProps) => {
    const timezone = filteredTimezones[index]
    const isSelected = value === timezone.value
    const checkmark = '✓'

    return (
      <div
        key={key}
        id={optionId(index)}
        style={style}
        className={cn(
          'hover:bg-accent hover:text-accent-foreground relative flex cursor-pointer items-center rounded-sm px-2 py-1.5 text-sm outline-none select-none',
          (isSelected || index === activeIndex) &&
            'bg-accent text-accent-foreground'
        )}
        onClick={() => selectTimezone(timezone)}
        role="option"
        aria-selected={isSelected}
        aria-setsize={filteredTimezones.length}
        aria-posinset={index + 1}
      >
        {timezone.label}
        {isSelected && (
          <span
            className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center"
            aria-hidden="true"
          >
            {checkmark}
          </span>
        )}
      </div>
    )
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange} modal>
      <PopoverTrigger asChild>
        <button
          ref={ref}
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? popoverId : undefined}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          data-placeholder={value ? undefined : ''}
          className={cn(selectTriggerClassName, className)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              handleOpenChange(true)
            }
          }}
        >
          <div className="flex w-full items-center justify-between pr-2">
            <span>{triggerLabel ?? selectedTimezoneLabel}</span>
          </div>
          <ChevronDown className="h-4 w-4 opacity-50" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        id={popoverId}
        align="start"
        collisionPadding={10}
        aria-label={ariaLabel ?? t('list')}
        className="max-h-[400px] w-auto min-w-[8rem] overflow-hidden p-0"
      >
        <div className="max-h-[398px] w-full min-w-(--radix-popover-trigger-width) overflow-x-hidden overflow-y-auto p-1">
          <div className="border-input sticky top-0 z-10 border-b p-2">
            <Input
              role="combobox"
              placeholder={t('search')}
              aria-label={t('search')}
              aria-expanded={filteredTimezones.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                activeIndex >= 0 ? optionId(activeIndex) : undefined
              }
              autoComplete="off"
              value={searchTerm}
              onChange={handleSearchChange}
              onKeyDown={handleSearchKeyDown}
              className="h-8"
            />
          </div>
          {filteredTimezones.length > 0 ? (
            <div style={{ height: `${LIST_HEIGHT}px`, width: '100%' }}>
              <AutoSizer>
                {({ height, width }) => (
                  <List
                    id={listId}
                    role="listbox"
                    containerRole="presentation"
                    aria-label={t('list')}
                    tabIndex={-1}
                    height={height}
                    width={width}
                    rowCount={filteredTimezones.length}
                    rowHeight={ROW_HEIGHT}
                    rowRenderer={rowRenderer}
                    overscanRowCount={10}
                    scrollToIndex={Math.max(activeIndex, 0)}
                    // Not read by List: re-renders the rows when they change.
                    activeIndex={activeIndex}
                    timezones={filteredTimezones}
                  />
                )}
              </AutoSizer>
            </div>
          ) : (
            <div className="text-muted-foreground px-2 py-1.5 text-sm">
              {t('empty')}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
})

export default TimezoneSelect
