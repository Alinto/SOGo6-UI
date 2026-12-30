'use client'

import { Button } from '@/components/ui/button'
import DateTimePicker from '@/components/ui/dates/date-time-picker'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ReminderPicker } from '@/components/ui/reminder-picker'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  CALENDAR_EVENT_DESCRIPTION_MAX_LENGTH,
  CALENDAR_EVENT_TITLE_MAX_LENGTH,
} from '@/features/calendars/calendar-constants'
import type { Calendar } from '@/features/calendars/calendars-types'
import { DEFAULT_CALENDAR_COLOR } from '@/features/calendars/calendars-types'
import {
  canAddTaskTo,
  getTaskPermissions,
} from '@/features/tasks/utils/task-permissions'
import { announce } from '@/lib/a11y/announcer'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { cn } from '@/lib/utils'
import { formatDistanceToNow, parseISO } from 'date-fns'
import { CornerLeftUp, Flag, MoreHorizontal, Trash2, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useTaskLabelsDraft } from '../hooks/use-task-labels-draft'
import type {
  Task,
  TaskCreateBody,
  TaskStatus,
  TaskUpdateBody,
} from '../tasks-types'
import { getPriorityLevel, type PriorityLevel } from '../utils/task-priority'
import {
  buildParentRelation,
  getParentUid,
  getSubtasks,
  getTaskUid,
} from '../utils/task-relations'
import { progressChangeBody, statusChangeBody } from '../utils/task-status'
import TaskLabelBadges from './labels/task-label-badges'
import TaskLabelPicker from './labels/task-label-picker'
import TaskCompleteCheckbox from './task-complete-checkbox'
import { getPriorityFlagClassName } from './task-priority-flag'
import TaskProgressField from './task-progress-field'
import TaskSubtasks from './task-subtasks'

const STATUSES: TaskStatus[] = [
  'needs_action',
  'in_process',
  'completed',
  'cancelled',
]

const PROGRESS_SAVE_DELAY_MS = 400

const NO_LABELS: string[] = []

const PRIORITY_VALUES = ['0', '1', '5', '9'] as const
type PriorityValue = (typeof PRIORITY_VALUES)[number]

/** iCal priority sent for each level (1 high, 5 medium, 9 low, 0 none). */
const PRIORITY_BY_LEVEL: Record<PriorityLevel, PriorityValue> = {
  none: '0',
  high: '1',
  medium: '5',
  low: '9',
}
const LEVEL_BY_PRIORITY: Record<PriorityValue, PriorityLevel> = {
  '0': 'none',
  '1': 'high',
  '5': 'medium',
  '9': 'low',
}

/** `yyyy-MM-ddTHH:mm` (local) ↔ ISO, as the date picker expects. */
function isoToLocalInput(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function localInputToIso(value: string): string | null {
  return value ? new Date(value).toISOString() : null
}

type TaskDetailPanelProps = {
  taskKey: string
  allTasks: Task[]
  calendars: Calendar[]
  onClose: () => void
  onOpenTask: (taskKey: string) => void
  onDelete: (taskKey: string) => void
  onToggleComplete: (task: Task) => Promise<void>
  onUpdate: (taskKey: string, body: TaskUpdateBody) => Promise<unknown>
  onCreate: (values: {
    calendarKey: string
    body: TaskCreateBody
  }) => Promise<unknown>
  className?: string
}

function PropertyRow({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 py-1">
      <span className="text-muted-foreground text-sm">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

function TaskDetailPanel({
  taskKey,
  allTasks,
  calendars,
  onClose,
  onOpenTask,
  onDelete,
  onToggleComplete,
  onUpdate,
  onCreate,
  className,
}: TaskDetailPanelProps) {
  const t = useTranslations('TASKS')
  const locale = useLocale()
  const dateLocale = useMemo(() => getDateFnsLocale(locale), [locale])

  const task = useMemo(
    () => allTasks.find((item) => (item.key ?? item.id) === taskKey) ?? null,
    [allTasks, taskKey]
  )

  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')

  const [progress, setProgress] = useState(task?.percent_complete ?? 0)

  // Reset the editable values when another task is opened, or the server
  // copy changes (state adjusted during render, not in an effect).
  const serverValues = [
    task?.key,
    task?.title,
    task?.description,
    task?.percent_complete,
  ].join('\u0000')
  const [syncedValues, setSyncedValues] = useState(serverValues)
  if (serverValues !== syncedValues) {
    setSyncedValues(serverValues)
    setTitle(task?.title ?? '')
    setDescription(task?.description ?? '')
    setProgress(task?.percent_complete ?? 0)
  }

  const calendar = useMemo(
    () =>
      calendars.find(
        (c) => (c.key ?? c.id) === (task?.calendar_key ?? task?.calendar_id)
      ),
    [calendars, task?.calendar_key, task?.calendar_id]
  )
  const { canModify, canDelete } = getTaskPermissions(
    { visibility: task?.visibility },
    calendar
  )
  const readOnly = !canModify

  const subtasks = useMemo(
    () => (task ? getSubtasks(allTasks, task) : []),
    [allTasks, task]
  )
  const parent = useMemo(() => {
    const parentUid = task ? getParentUid(task) : null
    if (!parentUid) return null
    return allTasks.find((item) => getTaskUid(item) === parentUid) ?? null
  }, [allTasks, task])

  const tAnnounce = useTranslations('ANNOUNCEMENTS')
  const save = useCallback(
    async (body: TaskUpdateBody) => {
      await onUpdate(taskKey, body)
      announce(tAnnounce('saved.string'))
    },
    [onUpdate, tAnnounce, taskKey]
  )

  const saveLabels = useCallback(
    (key: string, categories: string[]) => onUpdate(key, { categories }),
    [onUpdate]
  )
  const { labels, setLabels } = useTaskLabelsDraft(
    taskKey,
    task?.categories ?? NO_LABELS,
    saveLabels
  )

  // The slider moves continuously: save once it settles.
  const serverProgress = task?.percent_complete ?? 0
  useEffect(() => {
    if (progress === serverProgress) return
    const timer = window.setTimeout(() => {
      void save(progressChangeBody(progress))
    }, PROGRESS_SAVE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [progress, save, serverProgress])

  const commitTitle = () => {
    const value = title.trim()
    if (!task) return
    if (!value) {
      setTitle(task.title)
      return
    }
    if (value !== task.title) void save({ title: value })
  }

  const commitDescription = () => {
    if (!task) return
    const value = description.trim()
    if (value !== (task.description ?? '').trim()) {
      void save({ description: value || null })
    }
  }

  const handleAddSubtask = useCallback(
    async (subtaskTitle: string) => {
      const uid = task ? getTaskUid(task) : null
      const calendarKey = task?.calendar_key ?? task?.calendar_id
      if (!uid || !calendarKey) return
      await onCreate({
        calendarKey,
        body: {
          title: subtaskTitle,
          status: 'needs_action',
          priority: 0,
          percent_complete: 0,
          related_to: buildParentRelation(uid),
        },
      })
    },
    [onCreate, task]
  )

  if (!task) {
    return (
      <aside
        className={cn('flex h-full flex-col p-4', className)}
        data-testid="task-detail-panel"
      >
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label={t('detail.close.string')}
          >
            <X className="h-4 w-4" aria-hidden />
          </Button>
        </div>
        <p className="text-muted-foreground py-10 text-center text-sm">
          {t('detail.not_found.string')}
        </p>
      </aside>
    )
  }

  const status = task.status ?? 'needs_action'
  const reminderMinutes = task.reminders?.[0]?.minutes_before
  const priorityValue = PRIORITY_BY_LEVEL[getPriorityLevel(task.priority)]

  const statusLabels: Record<TaskStatus, string> = {
    needs_action: t('status.needs_action.string'),
    in_process: t('status.in_process.string'),
    completed: t('status.completed.string'),
    cancelled: t('status.cancelled.string'),
  }
  const priorityLabels: Record<PriorityValue, string> = {
    '0': t('priority.none.string'),
    '1': t('priority.high.string'),
    '5': t('priority.medium.string'),
    '9': t('priority.low.string'),
  }

  const relative = (iso?: string | null) => {
    if (!iso) return null
    try {
      return formatDistanceToNow(parseISO(iso), {
        addSuffix: true,
        locale: dateLocale,
      })
    } catch {
      return null
    }
  }
  const createdLabel = relative(task.created_at)
  const updatedLabel = relative(task.updated_at)

  return (
    <aside
      className={cn('flex h-full min-h-0 flex-col', className)}
      data-testid="task-detail-panel"
      aria-label={task.title}
    >
      <div className="flex items-center justify-end gap-1 px-3 pt-3">
        {canDelete && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                aria-label={t('detail.more_actions.string')}
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => onDelete(taskKey)}
                data-testid="task-detail-delete"
              >
                <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                {t('detail.delete.string')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onClose}
          aria-label={t('detail.close.string')}
          data-testid="task-detail-close"
        >
          <X className="h-4 w-4" aria-hidden />
        </Button>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pb-6">
        {parent && (
          <button
            type="button"
            onClick={() => parent.key && onOpenTask(parent.key)}
            className="text-muted-foreground hover:text-foreground inline-flex max-w-full items-center gap-1 text-xs"
          >
            <CornerLeftUp className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">
              {t('detail.subtasks.parent.string', { title: parent.title })}
            </span>
          </button>
        )}

        <div className="flex items-start gap-3">
          {/* As tall as the title's first line (py-1 + 28px), checkbox centred on it. */}
          <div className="flex h-9 shrink-0 items-center">
            <TaskCompleteCheckbox
              completed={status === 'completed'}
              label={task.title}
              onToggle={() => onToggleComplete(task)}
              disabled={readOnly}
            />
          </div>
          <Textarea
            value={title}
            onChange={(event) =>
              setTitle(event.target.value.replace(/\n/g, ''))
            }
            onBlur={commitTitle}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                event.currentTarget.blur()
              }
            }}
            rows={1}
            readOnly={readOnly}
            maxLength={CALENDAR_EVENT_TITLE_MAX_LENGTH}
            aria-label={t('detail.title_label.string')}
            placeholder={t('detail.title_placeholder.string')}
            className={cn(
              'field-sizing-content min-h-0 resize-none rounded-none border-0 bg-transparent px-0 py-1 text-xl leading-7 font-semibold shadow-none focus-visible:ring-0 md:text-xl md:leading-7 dark:bg-transparent',
              status === 'completed' && 'text-muted-foreground line-through'
            )}
            data-testid="task-detail-title"
          />
        </div>

        <div className="space-y-0.5">
          <PropertyRow label={t('detail.properties.status.string')}>
            <ToggleGroup
              type="single"
              size="sm"
              variant="outline"
              aria-label={t('detail.properties.status.string')}
              value={status}
              disabled={readOnly}
              onValueChange={(value) =>
                value &&
                void save(
                  statusChangeBody(value as TaskStatus, task.percent_complete)
                )
              }
              className="flex-wrap justify-start"
              data-testid="task-detail-status"
            >
              {STATUSES.map((item) => (
                <ToggleGroupItem
                  key={item}
                  value={item}
                  className="px-2 text-xs"
                  aria-label={statusLabels[item]}
                >
                  {statusLabels[item]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </PropertyRow>

          {status === 'in_process' && (
            <PropertyRow label={t('detail.properties.progress.string')}>
              <TaskProgressField
                value={progress}
                onChange={setProgress}
                disabled={readOnly}
              />
            </PropertyRow>
          )}

          <PropertyRow label={t('detail.properties.due.string')}>
            <DateTimePicker
              value={isoToLocalInput(task.due)}
              onChange={(value) => void save({ due: localInputToIso(value) })}
              shortcuts
              variant="chip"
              disabled={readOnly}
              aria-label={t('detail.properties.due.string')}
              data-testid="task-detail-due"
            />
          </PropertyRow>

          <PropertyRow label={t('detail.properties.start.string')}>
            <DateTimePicker
              value={isoToLocalInput(task.date_start)}
              onChange={(value) =>
                void save({ date_start: localInputToIso(value) })
              }
              shortcuts
              variant="chip"
              disabled={readOnly}
              aria-label={t('detail.properties.start.string')}
              data-testid="task-detail-start"
            />
          </PropertyRow>

          <PropertyRow label={t('detail.properties.priority.string')}>
            <Select
              value={priorityValue}
              disabled={readOnly}
              onValueChange={(value) => void save({ priority: Number(value) })}
            >
              <SelectTrigger
                className="h-8 w-44"
                aria-label={t('detail.properties.priority.string')}
                data-testid="task-detail-priority"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_VALUES.map((value) => (
                  <SelectItem key={value} value={value}>
                    <span className="inline-flex items-center gap-2">
                      <Flag
                        className={cn(
                          'h-3.5 w-3.5',
                          getPriorityFlagClassName(LEVEL_BY_PRIORITY[value])
                        )}
                        aria-hidden
                      />
                      {priorityLabels[value]}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </PropertyRow>

          <PropertyRow label={t('detail.properties.reminder.string')}>
            {task.due ? (
              <div className="w-44" data-testid="task-detail-reminder">
                <ReminderPicker
                  standalone
                  disabled={readOnly}
                  aria-label={t('detail.properties.reminder.string')}
                  value={
                    reminderMinutes === undefined
                      ? '-1'
                      : String(reminderMinutes)
                  }
                  onChange={(value) =>
                    void save({
                      reminders:
                        value === '-1'
                          ? []
                          : [
                              {
                                method: 'popup',
                                minutes_before: Number(value),
                              },
                            ],
                    })
                  }
                />
              </div>
            ) : (
              <span className="text-muted-foreground text-xs">
                {t('detail.reminder_needs_due.string')}
              </span>
            )}
          </PropertyRow>

          <PropertyRow label={t('detail.properties.calendar.string')}>
            <span className="inline-flex min-w-0 items-center gap-2 text-sm">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: calendar?.color ?? DEFAULT_CALENDAR_COLOR,
                }}
                aria-hidden
              />
              <span className="truncate">
                {calendar?.name ?? task.calendar_key}
              </span>
            </span>
          </PropertyRow>

          <PropertyRow label={t('detail.properties.labels.string')}>
            {readOnly ? (
              <TaskLabelBadges categories={task.categories} />
            ) : (
              <TaskLabelPicker value={labels} onChange={setLabels} />
            )}
          </PropertyRow>
        </div>

        <Textarea
          value={description ?? ''}
          onChange={(event) => setDescription(event.target.value)}
          onBlur={commitDescription}
          readOnly={readOnly}
          maxLength={CALENDAR_EVENT_DESCRIPTION_MAX_LENGTH}
          placeholder={t('detail.description_placeholder.string')}
          aria-label={t('form.description.string')}
          className="bg-muted/40 field-sizing-content min-h-24 resize-none border-0 shadow-none focus-visible:ring-1"
          data-testid="task-detail-description"
        />

        {/* One level of nesting: a subtask cannot get its own subtasks. */}
        {!parent && (
          <TaskSubtasks
            subtasks={subtasks}
            calendar={calendar}
            onToggleComplete={onToggleComplete}
            onAdd={handleAddSubtask}
            onOpen={onOpenTask}
            onDelete={onDelete}
            canAdd={canModify && canAddTaskTo(calendar)}
          />
        )}
      </div>

      {(createdLabel || updatedLabel) && (
        <footer className="text-muted-foreground border-t px-5 py-3 text-xs">
          {createdLabel && t('detail.created.string', { date: createdLabel })}
          {createdLabel && updatedLabel && ' · '}
          {updatedLabel && t('detail.updated.string', { date: updatedLabel })}
        </footer>
      )}
    </aside>
  )
}

export default memo(TaskDetailPanel)
