'use client'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'
import { Keyboard } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useId } from 'react'

interface ShortcutsHelpProps {
  enabled: boolean
  onEnabledChange: (enabled: boolean) => void
}

/** Keyboard shortcuts of the calendar, and the switch turning them off. */
function ShortcutsHelp({ enabled, onEnabledChange }: ShortcutsHelpProps) {
  const t = useTranslations('CALENDARS')
  const id = useId()
  const shortcuts = [
    { keys: ['N'], label: t('events.create.string') },
    { keys: ['T'], label: t('toolbar.today.string') },
    { keys: ['J', 'K'], label: t('shortcuts.nextPrevious.string') },
    { keys: ['D'], label: t('toolbar.views.day.string') },
    { keys: ['B'], label: t('toolbar.views.dayByCalendar.string') },
    { keys: ['W'], label: t('toolbar.views.week.string') },
    { keys: ['M'], label: t('toolbar.views.month.string') },
    { keys: ['A'], label: t('toolbar.views.schedule.string') },
  ]

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-muted-foreground"
          aria-label={t('shortcuts.title.string')}
          title={t('shortcuts.title.string')}
        >
          <Keyboard className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <div className="mb-3 flex items-center justify-between gap-2">
          <Label htmlFor={id} className="font-semibold">
            {t('shortcuts.title.string')}
          </Label>
          <Switch id={id} checked={enabled} onCheckedChange={onEnabledChange} />
        </div>
        <dl className="space-y-1.5 text-sm">
          {shortcuts.map(({ keys, label }) => (
            <div key={label} className="flex items-center justify-between">
              <dt>{label}</dt>
              <dd className="flex gap-1">
                {keys.map((key) => (
                  <kbd
                    key={key}
                    className="bg-muted min-w-6 rounded border px-1.5 py-0.5 text-center font-sans text-xs"
                  >
                    {key}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </PopoverContent>
    </Popover>
  )
}

export default memo(ShortcutsHelp)
