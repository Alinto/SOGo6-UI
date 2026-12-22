'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAnnounceRemoved } from '@/hooks/use-announce-removed'
import { useListFocus } from '@/hooks/use-list-focus'
import { cn } from '@/lib/utils'
import { Tag, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useMemo, useState, type KeyboardEvent } from 'react'

const MAX_LABEL_LENGTH = 50
const MAX_SUGGESTIONS = 6

type TaskLabelsInputProps = {
  value: string[]
  onChange: (labels: string[]) => void
  /** Labels used elsewhere, offered while typing. */
  suggestions?: string[]
  className?: string
}

function TaskLabelsInput({
  value,
  onChange,
  suggestions = [],
  className,
}: TaskLabelsInputProps) {
  const t = useTranslations('TASKS')
  const [draft, setDraft] = useState('')

  const matches = useMemo(() => {
    const query = draft.trim().toLowerCase()
    return suggestions
      .filter((label) => !value.includes(label))
      .filter((label) => !query || label.toLowerCase().includes(query))
      .slice(0, MAX_SUGGESTIONS)
  }, [draft, suggestions, value])

  const add = (label: string) => {
    const clean = label.trim().slice(0, MAX_LABEL_LENGTH)
    if (!clean || value.includes(clean)) {
      setDraft('')
      return
    }
    onChange([...value, clean])
    setDraft('')
  }

  const announceRemoved = useAnnounceRemoved()
  const listRef = useListFocus<HTMLDivElement>()

  const remove = (label: string) => {
    announceRemoved(label)
    onChange(value.filter((l) => l !== label))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      add(draft)
    } else if (event.key === 'Backspace' && !draft && value.length > 0) {
      remove(value[value.length - 1])
    }
  }

  return (
    <div className={cn('space-y-2', className)} data-testid="task-labels-input">
      <div ref={listRef} className="flex flex-wrap items-center gap-1.5">
        {value.map((label) => (
          <span
            key={label}
            data-focus-item={label}
            className="bg-muted inline-flex items-center gap-1 rounded-md py-0.5 pr-0.5 pl-2 text-xs font-medium"
          >
            <Tag className="h-3 w-3" aria-hidden />
            {label}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={() => remove(label)}
              aria-label={t('labels.remove.string', { label })}
            >
              <X className="h-3 w-3" aria-hidden />
            </Button>
          </span>
        ))}
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => draft.trim() && add(draft)}
          placeholder={t('labels.add_placeholder.string')}
          aria-label={t('labels.add_label.string')}
          maxLength={MAX_LABEL_LENGTH}
          className="h-7 min-w-28 flex-1 border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
          data-testid="task-labels-input-field"
        />
      </div>
      {draft && matches.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {matches.map((label) => (
            <button
              key={label}
              type="button"
              // Keep focus in the input so blur does not add the draft first.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => add(label)}
              className="border-border hover:bg-muted rounded-md border border-dashed px-2 py-0.5 text-xs"
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default memo(TaskLabelsInput)
