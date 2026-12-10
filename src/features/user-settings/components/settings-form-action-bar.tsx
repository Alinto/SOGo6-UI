'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'
import { memo, useEffect, useId, useRef } from 'react'
import {
  useSettingsBlock,
  useSettingsSaveStore,
  type SettingsSaveStore,
} from './settings-save-context'

interface SettingsFormActionBarProps {
  onReset: () => void
  disableReset: boolean
  disableSubmit: boolean
  resetLabel: string
  submitLabel: string
  hint?: string
  isLoading?: boolean
  /** True while the form has unsaved changes or is saving. */
  visible: boolean
}

interface RegisteredProps {
  store: SettingsSaveStore
  onReset: () => void
  disableSubmit: boolean
  isLoading: boolean
  visible: boolean
}

/*
 * Inside a settings group page, the form does not show its own bar: it hands
 * its state to the page's single save bar, and keeps a hidden submit button
 * so that bar can submit it (validation and onSubmit run as usual).
 */
function RegisteredActionBar({
  store,
  onReset,
  disableSubmit,
  isLoading,
  visible,
}: RegisteredProps) {
  const key = useId()
  const block = useSettingsBlock()
  const submitRef = useRef<HTMLButtonElement>(null)
  const resetRef = useRef(onReset)

  useEffect(() => {
    resetRef.current = onReset
  }, [onReset])

  useEffect(() => {
    store.set(key, {
      sectionId: block?.id ?? '',
      sectionTitle: block?.title ?? '',
      dirty: visible,
      saving: isLoading,
      canSubmit: !disableSubmit && !isLoading,
      submit: () => submitRef.current?.form?.requestSubmit(submitRef.current),
      reset: () => resetRef.current(),
    })
  }, [store, key, block?.id, block?.title, visible, isLoading, disableSubmit])

  useEffect(() => () => store.remove(key), [store, key])

  return (
    <button
      ref={submitRef}
      type="submit"
      hidden
      tabIndex={-1}
      aria-hidden="true"
    />
  )
}

const SettingsFormActionBar = memo(function SettingsFormActionBar({
  onReset,
  disableReset,
  disableSubmit,
  resetLabel,
  submitLabel,
  hint,
  isLoading = false,
  visible,
}: SettingsFormActionBarProps) {
  const store = useSettingsSaveStore()

  if (store) {
    return (
      <RegisteredActionBar
        store={store}
        onReset={onReset}
        disableSubmit={disableSubmit}
        isLoading={isLoading}
        visible={visible}
      />
    )
  }

  if (!visible) return null

  // Floating card at the bottom of the page content: it never covers a field,
  // since the page scrolls under it and ends with enough room.
  return (
    <div
      className={cn(
        'bg-background/95 supports-[backdrop-filter]:bg-background/85 sticky bottom-4 z-10 rounded-xl border px-4 py-3 shadow-lg backdrop-blur',
        'animate-in fade-in slide-in-from-bottom-2 duration-200'
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {hint ? (
          <p
            className="flex items-center gap-2 text-sm font-medium"
            role="status"
          >
            <span
              className="bg-warning size-2 shrink-0 rounded-full"
              aria-hidden="true"
            />
            {hint}
          </p>
        ) : (
          <span className="hidden sm:block" />
        )}
        <div className="flex gap-2 sm:ml-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disableReset || isLoading}
            onClick={onReset}
          >
            {resetLabel}
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={disableSubmit || isLoading}
            aria-busy={isLoading}
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  )
})

export default SettingsFormActionBar
