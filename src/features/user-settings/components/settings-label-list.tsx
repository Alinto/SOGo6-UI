'use client'

import { Button } from '@/components/ui/button'
import { ColorPicker } from '@/components/ui/color-picker'
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { useAnnounceRemoved } from '@/hooks/use-announce-removed'
import { useListFocus } from '@/hooks/use-list-focus'
import { Lock, Plus, Trash2 } from 'lucide-react'
import { useId, useRef } from 'react'
import { useFieldArray, useWatch, type Control } from 'react-hook-form'
import { SettingsSection } from './settings-page-layout'

/**
 * Colours offered for a label: mid tones that stay readable on light and dark
 * backgrounds, as a dot or as the tinted chip drawn on mails and events.
 */
export const LABEL_COLORS = [
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#22c55e',
  '#14b8a6',
  '#0ea5e9',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#64748b',
]

export interface SettingsLabel {
  name: string
  color: string
  isDefault: boolean
  /** Shown and edited instead of name (an IMAP keyword) when set. */
  label?: string
}

/** Shape of the forms using the list: their labels are in `categories`. */
interface SettingsLabelListValues {
  categories: SettingsLabel[]
}

export interface SettingsLabelListMessages {
  /** Title of the card. */
  title: string
  description?: string
  /** "Add label" button. */
  add: string
  /** Shown in the card when there is no label. */
  empty: string
  /** Hint next to a built-in label, which cannot be renamed or deleted. */
  defaultHint: string
  /** Accessible name and placeholder of the name input. */
  nameLabel: string
  /** Stands for the name of a label not named yet. */
  untitled: string
  /** Accessible name of the colour button, e.g. "Color of Work". */
  colorLabel: (name: string) => string
  /** Accessible name of the delete button, e.g. "Delete Work". */
  deleteLabel: (name: string) => string
  /** Translated name of a built-in label (its stored name is a key). */
  defaultName: (name: string) => string
}

interface SettingsLabelListProps<T extends SettingsLabelListValues> {
  control: Control<T>
  messages: SettingsLabelListMessages
}

interface DefaultLabelNameProps {
  name: string
  messages: SettingsLabelListMessages
}

function DefaultLabelName({ name, messages }: DefaultLabelNameProps) {
  const hintId = useId()

  return (
    <>
      <span
        className="min-w-0 flex-1 truncate px-2 text-sm leading-8"
        aria-describedby={hintId}
      >
        {messages.defaultName(name)}
      </span>
      <span
        className="text-muted-foreground flex size-8 shrink-0 items-center justify-center"
        title={messages.defaultHint}
      >
        <Lock className="size-3.5" aria-hidden="true" />
        <span id={hintId} className="sr-only">
          {messages.defaultHint}
        </span>
      </span>
    </>
  )
}

/**
 * Editable list of coloured labels (mail, calendar or contact labels), drawn
 * as a SettingsSection card with one light row per label (colour dot, name)
 * and an "Add" button. Built-in labels keep their name and show a lock; the
 * others are renamed in place and deleted from a button shown on hover.
 */
export function SettingsLabelList<T extends SettingsLabelListValues>({
  control,
  messages,
}: SettingsLabelListProps<T>) {
  // The list only touches `categories`, whatever the other fields of the form.
  const labelControl = control as unknown as Control<SettingsLabelListValues>
  const { fields, append, remove } = useFieldArray({
    control: labelControl,
    name: 'categories',
  })
  const labels = useWatch({ control: labelControl, name: 'categories' })

  const displayName = (index: number) => {
    const label = labels?.[index]
    if (!label) return messages.untitled
    if (label.isDefault) return messages.defaultName(label.name)
    return (label.label || label.name).trim() || messages.untitled
  }

  const announceRemoved = useAnnounceRemoved()
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const listRef = useListFocus<HTMLUListElement>({ fallbackRef: addButtonRef })

  const addLabel = () =>
    append(
      { name: '', color: LABEL_COLORS[0], isDefault: false },
      { focusName: `categories.${fields.length}.name` }
    )

  return (
    <SettingsSection
      title={messages.title}
      description={messages.description}
      actions={
        <Button
          ref={addButtonRef}
          type="button"
          variant="outline"
          size="sm"
          onClick={addLabel}
        >
          <Plus className="size-4" aria-hidden="true" />
          {messages.add}
        </Button>
      }
    >
      {fields.length === 0 ? (
        <p className="text-muted-foreground px-4 py-8 text-center text-sm sm:px-5">
          {messages.empty}
        </p>
      ) : (
        <ul ref={listRef} className="divide-y">
          {fields.map((label, index) => (
            <li
              key={label.id}
              data-focus-item={label.id}
              className="group hover:bg-muted/40 flex items-start gap-1 px-2 py-1 transition-colors sm:px-3"
            >
              <FormField
                control={labelControl}
                name={`categories.${index}.color`}
                render={({ field }) => (
                  <div className="flex shrink-0">
                    <ColorPicker
                      aria-label={messages.colorLabel(displayName(index))}
                      value={field.value}
                      onChange={field.onChange}
                      colors={LABEL_COLORS}
                      variant="dot"
                      allowCustom={false}
                    />
                  </div>
                )}
              />
              {label.isDefault ? (
                <DefaultLabelName name={label.name} messages={messages} />
              ) : (
                <>
                  <FormField
                    control={labelControl}
                    // A label with a display label (migrated from SOGo 5) edits
                    // it: its name is the IMAP keyword already set on mails.
                    name={
                      label.label
                        ? `categories.${index}.label`
                        : `categories.${index}.name`
                    }
                    render={({ field }) => (
                      <FormItem className="min-w-0 flex-1 space-y-1">
                        <FormControl>
                          <Input
                            {...field}
                            type="text"
                            aria-label={messages.nameLabel}
                            placeholder={messages.nameLabel}
                            className="hover:border-input focus-visible:border-input h-8 border-transparent bg-transparent px-2 shadow-none"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive size-8 shrink-0 focus-visible:opacity-100 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
                    aria-label={messages.deleteLabel(displayName(index))}
                    onClick={() => {
                      announceRemoved(displayName(index))
                      remove(index)
                    }}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  )
}
