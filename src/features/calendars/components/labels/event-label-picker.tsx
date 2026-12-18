'use client'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn, tagDismissButtonClassName } from '@/lib/utils'
import { Plus, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useMemo } from 'react'
import type { CalendarTag } from '../../calendars-types'
import { useCalendarLabelDisplayName } from '../../hooks/use-calendar-label-display-name'
import {
  calendarLabelColor,
  resolveEventLabels,
} from '../../utils/calendar-labels'
import EventLabelBadges from './event-label-badges'

type EventLabelPickerProps = {
  /** Values stored in the event: label names (keys for built-in labels). */
  value: string[]
  onChange: (value: string[]) => void
  /** Labels of the user preferences, the ones that can be chosen. */
  labels: CalendarTag[]
  disabled?: boolean
}

/**
 * Chooses the labels of an event among the user's labels. The event stores
 * each label by its name: the untranslated key of a built-in label. A value
 * no label matches (imported event, renamed label) stays listed, in grey, and
 * can only be removed.
 */
function EventLabelPicker({
  value,
  onChange,
  labels,
  disabled = false,
}: EventLabelPickerProps) {
  const t = useTranslations('CALENDARS')
  const displayName = useCalendarLabelDisplayName()
  const selected = useMemo(
    () => resolveEventLabels(value, labels),
    [value, labels]
  )
  // Selected values, compared without case like the server does.
  const selectedNames = useMemo(
    () => new Set(value.map((name) => name.toLowerCase())),
    [value]
  )

  const toggle = (name: string, checked: boolean) => {
    if (checked) {
      if (!selectedNames.has(name.toLowerCase())) onChange([...value, name])
      return
    }
    onChange(value.filter((item) => item.toLowerCase() !== name.toLowerCase()))
  }

  return (
    <div className={cn('flex flex-col', selected.length > 0 && 'gap-2')}>
      <EventLabelBadges
        labels={selected}
        renderAction={(label, name) =>
          disabled ? null : (
            <button
              type="button"
              onClick={() => toggle(label.name, false)}
              className={tagDismissButtonClassName('p-0.5')}
              aria-label={t('eventForm.labels.remove.string', { label: name })}
            >
              <X className="h-3 w-3" />
            </button>
          )
        }
      />
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit gap-1"
            disabled={disabled}
          >
            <Plus className="h-4 w-4" />
            {t('eventForm.labels.choose.string')}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64 p-2">
          {labels.length === 0 ? (
            <p className="text-muted-foreground p-2 text-sm">
              {t('eventForm.labels.empty.string')}
            </p>
          ) : (
            <div
              className="flex max-h-64 flex-col overflow-y-auto"
              role="group"
              aria-label={t('eventForm.labels.label.string')}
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
                    style={{ backgroundColor: calendarLabelColor(label) }}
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
    </div>
  )
}

export default memo(EventLabelPicker)
