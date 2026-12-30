'use client'

import AddButton from '@/components/add-button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useAnnounceRemoved } from '@/hooks/use-announce-removed'
import { useListFocus } from '@/hooks/use-list-focus'
import { tagDismissButtonClassName } from '@/lib/utils'
import { X } from 'lucide-react'
import { memo, useMemo, type ReactNode } from 'react'
import LabelBadges from './label-badges'
import {
  labelColor,
  resolveLabels,
  type PreferenceLabel,
  type ResolvedLabel,
} from './label-utils'

export type LabelPickerTexts = {
  /** Button opening the list. */
  choose: string
  /** Shown when the user has no label. */
  empty: string
  /** Accessible name of the list of labels. */
  group: string
  /** Accessible name of the remove button of a label. */
  remove: (displayName: string) => string
  /** Tooltip of a label no preference defines. */
  unknown: (displayName: string) => string
}

type LabelPickerProps = {
  /** Values stored in the item: label names (keys for built-in labels). */
  value: string[]
  onChange: (value: string[]) => void
  /** Labels of the user preferences, the ones that can be chosen. */
  labels: PreferenceLabel[]
  /** Shown name of a label (built-in labels translated). */
  displayName: (label: Pick<ResolvedLabel, 'name'>) => string
  texts: LabelPickerTexts
  disabled?: boolean
  /**
   * Heading of the field (its form label), with the "Add …" button that
   * opens the list on its right and the chosen labels below.
   */
  title: ReactNode
}

/**
 * Chooses the labels of an item among the user's labels. The item stores each
 * label by its name: the untranslated key of a built-in label. A value no
 * label matches (imported item, renamed label) stays listed, in grey, and can
 * only be removed.
 */
function LabelPicker({
  value,
  onChange,
  labels,
  displayName,
  texts,
  disabled = false,
  title,
}: LabelPickerProps) {
  const selected = useMemo(() => resolveLabels(value, labels), [value, labels])
  // Selected values, compared without case like the server does.
  const selectedNames = useMemo(
    () => new Set(value.map((name) => name.toLowerCase())),
    [value]
  )

  // The "Add" button is in the list: it takes the focus once no label is left.
  const listRef = useListFocus<HTMLDivElement>()
  const announceRemoved = useAnnounceRemoved()

  const toggle = (name: string, checked: boolean) => {
    if (checked) {
      if (!selectedNames.has(name.toLowerCase())) onChange([...value, name])
      return
    }
    onChange(value.filter((item) => item.toLowerCase() !== name.toLowerCase()))
  }

  const badges = (
    <LabelBadges
      labels={selected}
      displayName={displayName}
      unknownTitle={texts.unknown}
      renderAction={(label, name) =>
        disabled ? null : (
          <button
            type="button"
            onClick={() => {
              announceRemoved(name)
              toggle(label.name, false)
            }}
            className={tagDismissButtonClassName('p-0.5')}
            aria-label={texts.remove(name)}
          >
            <X className="h-3 w-3" />
          </button>
        )
      }
    />
  )

  const trigger = (
    <PopoverTrigger asChild>
      <AddButton label={texts.choose} className="ml-auto" disabled={disabled} />
    </PopoverTrigger>
  )

  return (
    <Popover>
      <div ref={listRef} className="flex flex-col gap-2">
        {/* The heading with the button facing it, the chosen labels below. */}
        <div className="flex items-center justify-between gap-2">
          {title}
          {trigger}
        </div>
        {badges}
      </div>
      <PopoverContent align="end" className="w-64 p-2">
        {labels.length === 0 ? (
          <p className="text-muted-foreground p-2 text-sm">{texts.empty}</p>
        ) : (
          // The list is portaled out of the form dialog, whose scroll lock
          // blocks the wheel and touch scroll outside it: they stop here.
          <div
            className="flex max-h-64 flex-col overflow-y-auto"
            role="group"
            aria-label={texts.group}
            onWheel={(event) => event.stopPropagation()}
            onTouchMove={(event) => event.stopPropagation()}
          >
            {labels.map((label) => (
              <label
                key={label.name}
                className="hover:bg-muted flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5"
              >
                <Checkbox
                  checked={selectedNames.has(label.name.toLowerCase())}
                  onCheckedChange={(checked) =>
                    toggle(label.name, checked === true)
                  }
                />
                <span
                  aria-hidden="true"
                  className="size-3 shrink-0 rounded-full border"
                  style={{ backgroundColor: labelColor(label) }}
                />
                <span className="flex-1 truncate text-sm">
                  {displayName(label)}
                </span>
              </label>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

export default memo(LabelPicker)
