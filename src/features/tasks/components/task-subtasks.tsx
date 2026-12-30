'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CALENDAR_EVENT_TITLE_MAX_LENGTH } from '@/features/calendars/calendar-constants'
import type { Calendar } from '@/features/calendars/calendars-types'
import { getTaskPermissions } from '@/features/tasks/utils/task-permissions'
import { useListFocus } from '@/hooks/use-list-focus'
import { cn } from '@/lib/utils'
import { Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useRef, useState, type FormEvent } from 'react'
import type { Task } from '../tasks-types'
import TaskCompleteCheckbox from './task-complete-checkbox'

type TaskSubtasksProps = {
  subtasks: Task[]
  /** Calendar of the subtasks: its rights allow to complete or delete each. */
  calendar: Calendar | undefined
  onToggleComplete: (task: Task) => Promise<void>
  onAdd: (title: string) => Promise<unknown>
  onOpen: (taskKey: string) => void
  onDelete: (taskKey: string) => void
  /** Show the field adding a subtask. */
  canAdd: boolean
}

function TaskSubtasks({
  subtasks,
  calendar,
  onToggleComplete,
  onAdd,
  onOpen,
  onDelete,
  canAdd,
}: TaskSubtasksProps) {
  const t = useTranslations('TASKS')
  const [title, setTitle] = useState('')
  const [pending, setPending] = useState(false)
  const addRef = useRef<HTMLInputElement>(null)
  const listRef = useListFocus<HTMLUListElement>({ fallbackRef: addRef })
  const done = subtasks.filter((s) => s.status === 'completed').length

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const value = title.trim()
    if (!value || pending) return
    setPending(true)
    try {
      await onAdd(value)
      setTitle('')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="space-y-2" data-testid="task-subtasks">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">
          {t('detail.subtasks.title.string')}
        </h3>
        {subtasks.length > 0 && (
          <span className="text-muted-foreground text-xs">
            {t('subtasks_count.string', { done, total: subtasks.length })}
          </span>
        )}
      </div>

      {subtasks.length > 0 && (
        <ul ref={listRef} className="space-y-0.5">
          {subtasks.map((subtask) => {
            const key = subtask.key ?? subtask.id ?? ''
            const isDone = subtask.status === 'completed'
            const { canModify, canDelete } = getTaskPermissions(
              subtask,
              calendar
            )
            return (
              <li
                key={key}
                data-focus-item={key}
                className="group/subtask hover:bg-muted/60 flex items-center gap-2 rounded-md px-1.5 py-1"
              >
                <TaskCompleteCheckbox
                  completed={isDone}
                  label={subtask.title}
                  onToggle={() => onToggleComplete(subtask)}
                  disabled={!canModify}
                />
                <button
                  type="button"
                  onClick={() => key && onOpen(key)}
                  className={cn(
                    'min-w-0 flex-1 truncate text-left text-sm',
                    isDone && 'text-muted-foreground line-through'
                  )}
                >
                  {subtask.title}
                </button>
                {canDelete && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 opacity-0 group-hover/subtask:opacity-100 focus-visible:opacity-100"
                    onClick={() => key && onDelete(key)}
                    aria-label={t('actions.delete_named.string', {
                      title: subtask.title,
                    })}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {canAdd && (
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 px-1.5"
        >
          <Plus
            className="text-muted-foreground h-4 w-4 shrink-0"
            aria-hidden
          />
          <Input
            ref={addRef}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('detail.subtasks.add_placeholder.string')}
            aria-label={t('detail.subtasks.add_label.string')}
            maxLength={CALENDAR_EVENT_TITLE_MAX_LENGTH}
            disabled={pending}
            className="h-8 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
            data-testid="task-subtasks-add"
          />
        </form>
      )}
    </section>
  )
}

export default memo(TaskSubtasks)
