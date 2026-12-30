'use client'

import { Button } from '@/components/ui/button'
import Spinner from '@/components/ui/spinner'
import { announce } from '@/lib/a11y/announcer'
import { focusIfLost } from '@/lib/a11y/focus'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useRef, type FocusEvent } from 'react'
import {
  useSettingsSaveEntries,
  useSettingsSaveStore,
} from './settings-save-context'

interface SettingsSaveBarProps {
  /** Called with a section id when its name is clicked in the bar. */
  onShowSection: (sectionId: string) => void
}

/**
 * The one save bar of a settings group page. It appears while at least one
 * form has unsaved changes, names the sections concerned, and saves or
 * discards all of them. A form that fails validation shows its errors and
 * stays changed; the others are saved.
 */
function SettingsSaveBar({ onShowSection }: SettingsSaveBarProps) {
  const t = useTranslations('US_USER_SETTINGS')
  const store = useSettingsSaveStore()
  const entries = useSettingsSaveEntries(store)
  const changed = entries.filter((entry) => entry.dirty)
  const saving = changed.some((entry) => entry.saving)
  const canSave = changed.some((entry) => entry.canSubmit)

  const sections = changed.filter(
    (entry, index) =>
      changed.findIndex((other) => other.sectionId === entry.sectionId) ===
      index
  )

  const isShown = changed.length > 0
  const message = t('unsaved_changes.string')
  useEffect(() => {
    if (isShown) announce(message)
  }, [isShown, message])

  // The bar goes away once saved: back to the field the user came from.
  const cameFromRef = useRef<HTMLElement | null>(null)
  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    const from = event.relatedTarget
    if (from instanceof HTMLElement && !event.currentTarget.contains(from)) {
      cameFromRef.current = from
    }
  }
  const wasShown = useRef(isShown)
  useEffect(() => {
    if (wasShown.current === isShown) return
    wasShown.current = isShown
    if (isShown) return
    return focusIfLost(() =>
      cameFromRef.current?.isConnected ? cameFromRef.current : null
    )
  }, [isShown])

  const save = () => {
    changed
      .filter((entry) => entry.canSubmit)
      .forEach((entry) => entry.submit())
  }

  const discard = () => {
    changed.forEach((entry) => entry.reset())
  }

  if (!isShown) return null

  return (
    <div
      onFocus={handleFocus}
      className={cn(
        'bg-background/95 supports-[backdrop-filter]:bg-background/85 sticky bottom-4 z-20 rounded-xl border px-4 py-3 shadow-lg backdrop-blur',
        'animate-in fade-in slide-in-from-bottom-2 duration-200'
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="flex items-center gap-2 text-sm font-medium">
            <span
              className="bg-warning size-2 shrink-0 rounded-full"
              aria-hidden="true"
            />
            {message}
          </p>
          <ul className="flex flex-wrap gap-x-1 gap-y-0.5 pl-4">
            {sections.map((entry) => (
              <li
                key={entry.sectionId}
                className="before:text-muted-foreground flex items-center not-first:before:mr-1 not-first:before:text-xs not-first:before:content-['·']"
              >
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-sm text-xs underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:outline-none"
                  aria-label={t('go_to_section.string', {
                    section: entry.sectionTitle,
                  })}
                  onClick={() => onShowSection(entry.sectionId)}
                >
                  {entry.sectionTitle}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex shrink-0 gap-2 sm:ml-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={discard}
          >
            {t('actions.discard.string')}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={saving || !canSave}
            aria-busy={saving}
            onClick={save}
          >
            {saving ? <Spinner /> : null}
            {t('actions.save.string')}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default memo(SettingsSaveBar)
