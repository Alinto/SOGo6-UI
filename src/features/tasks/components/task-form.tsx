'use client'

import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import DateTimePicker from '@/components/ui/dates/date-time-picker'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { ReminderPicker } from '@/components/ui/reminder-picker'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  CALENDAR_EVENT_DESCRIPTION_MAX_LENGTH,
  CALENDAR_EVENT_TITLE_MAX_LENGTH,
} from '@/features/calendars/calendar-constants'
import type { Calendar } from '@/features/calendars/calendars-types'
import { DEFAULT_CALENDAR_COLOR } from '@/features/calendars/calendars-types'
import TaskLabelsInput from '@/features/tasks/components/task-labels-input'
import { getPriorityFlagClassName } from '@/features/tasks/components/task-priority-flag'
import TaskProgressField from '@/features/tasks/components/task-progress-field'
import type {
  Task,
  TaskCreateBody,
  TaskDraft,
} from '@/features/tasks/tasks-types'
import { getPriorityLevel } from '@/features/tasks/utils/task-priority'
import { clampTaskProgress } from '@/features/tasks/utils/task-progress'
import { buildParentRelation } from '@/features/tasks/utils/task-relations'
import { cn } from '@/lib/utils'
import {
  formDialogBodyClassName,
  formDialogContentClassName,
  formDialogFooterClassName,
  formDialogHeaderClassName,
} from '@/lib/utils/form-dialog-layout'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown, Flag } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import * as z from 'zod'

const taskStatuses = [
  'needs_action',
  'in_process',
  'completed',
  'cancelled',
] as const

const NO_REMINDER = '-1'

const taskFormFieldsSchema = z.object({
  title: z.string().min(1).max(CALENDAR_EVENT_TITLE_MAX_LENGTH),
  description: z
    .string()
    .max(CALENDAR_EVENT_DESCRIPTION_MAX_LENGTH)
    .optional()
    .nullable(),
  calendar_key: z.string().min(1),
  due: z.string().optional().nullable(),
  date_start: z.string().optional().nullable(),
  status: z.enum(taskStatuses).default('needs_action'),
  priority: z.number().min(0).max(9).default(0),
  percent_complete: z.number().min(0).max(100).optional().nullable(),
  visibility: z
    .enum(['public', 'private', 'confidential'])
    .optional()
    .nullable(),
  categories: z.array(z.string()).default([]),
  reminder: z.string().default(NO_REMINDER),
})

type TaskFormTranslator = (key: string) => string

function parseTaskFormBound(value: string | null | undefined): Date | null {
  if (!value) return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function createTaskFormSchema(t: TaskFormTranslator) {
  return taskFormFieldsSchema.superRefine((values, ctx) => {
    const start = parseTaskFormBound(values.date_start)
    const due = parseTaskFormBound(values.due)
    if (start && due && due < start) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: t('form.errors.date_order.string'),
        path: ['due'],
      })
    }
  })
}

type TaskFormValues = z.input<typeof taskFormFieldsSchema>

type TaskFormProps = {
  open: boolean
  calendars: Calendar[]
  task?: Task | null
  defaultCalendarKey?: string | null
  /** Prefill for a new task (quick actions, create from mail, subtask). */
  draft?: TaskDraft | null
  /** Labels used by other tasks, offered while typing. */
  labelSuggestions?: string[]
  onClose: () => void
  onSubmit: (values: {
    calendarKey: string
    body: TaskCreateBody
    taskKey?: string
  }) => Promise<void>
}

function toDatetimeLocal(iso?: string | null): string {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  } catch {
    return ''
  }
}

function fromDatetimeLocal(value: string): string | null {
  if (!value) return null
  return new Date(value).toISOString()
}

const PRIORITY_OPTIONS = [
  { value: '0', key: 'none' },
  { value: '1', key: 'high' },
  { value: '5', key: 'medium' },
  { value: '9', key: 'low' },
] as const

function TaskForm({
  open,
  calendars,
  task,
  defaultCalendarKey,
  draft,
  labelSuggestions = [],
  onClose,
  onSubmit,
}: TaskFormProps) {
  const t = useTranslations('TASKS')
  const isEdit = Boolean(task?.key ?? task?.id)
  const schema = useMemo(() => createTaskFormSchema(t), [t])
  const [moreOpen, setMoreOpen] = useState(false)

  const resolveCalendar = useCallback(
    (key?: string | null) =>
      key && calendars.some((c) => (c.key ?? c.id) === key)
        ? key
        : (calendars[0]?.key ?? calendars[0]?.id ?? ''),
    [calendars]
  )

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      calendar_key: resolveCalendar(defaultCalendarKey),
      due: '',
      date_start: '',
      status: 'needs_action',
      priority: 0,
      percent_complete: 0,
      visibility: 'public',
      categories: [],
      reminder: NO_REMINDER,
    },
  })

  useEffect(() => {
    if (!open) return
    if (task) {
      form.reset({
        title: task.title,
        description: task.description ?? '',
        calendar_key:
          task.calendar_key ?? task.calendar_id ?? defaultCalendarKey ?? '',
        due: toDatetimeLocal(task.due),
        date_start: toDatetimeLocal(task.date_start),
        status: task.status ?? 'needs_action',
        priority: task.priority ?? 0,
        percent_complete: task.percent_complete ?? 0,
        visibility: task.visibility ?? 'public',
        categories: task.categories ?? [],
        reminder:
          task.reminders?.[0] !== undefined
            ? String(task.reminders[0].minutes_before)
            : NO_REMINDER,
      })
      setMoreOpen(Boolean(task.date_start) || task.status !== 'needs_action')
    } else {
      form.reset({
        title: draft?.title ?? '',
        description: draft?.description ?? '',
        calendar_key: resolveCalendar(draft?.calendarKey ?? defaultCalendarKey),
        due: toDatetimeLocal(draft?.due),
        date_start: '',
        status: 'needs_action',
        priority: 0,
        percent_complete: 0,
        visibility: 'public',
        categories: [],
        reminder: NO_REMINDER,
      })
      setMoreOpen(false)
    }
  }, [open, task, defaultCalendarKey, draft, form, resolveCalendar])

  const status = form.watch('status')
  const due = form.watch('due')
  const prevStatusRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (!open) {
      prevStatusRef.current = undefined
      return
    }
    const prev = prevStatusRef.current
    prevStatusRef.current = status
    if (prev === undefined || prev === status) return

    if (status === 'completed') {
      form.setValue('percent_complete', 100)
    } else if (status === 'needs_action' || status === 'cancelled') {
      form.setValue('percent_complete', 0)
    }
  }, [status, open, form])

  const handleSubmit = form.handleSubmit(async (values) => {
    const reminderMinutes = Number(values.reminder ?? NO_REMINDER)
    // Reaching 100% completes the task.
    const formStatus =
      values.status === 'in_process' &&
      clampTaskProgress(values.percent_complete) >= 100
        ? 'completed'
        : (values.status ?? 'needs_action')
    const body: TaskCreateBody = {
      title: values.title,
      description: values.description || null,
      due: fromDatetimeLocal(values.due ?? ''),
      date_start: fromDatetimeLocal(values.date_start ?? ''),
      status: formStatus,
      priority: values.priority ?? 0,
      percent_complete:
        formStatus === 'completed'
          ? 100
          : formStatus === 'in_process'
            ? clampTaskProgress(values.percent_complete)
            : 0,
      visibility: values.visibility ?? null,
      completed_at:
        formStatus === 'completed' ? new Date().toISOString() : null,
      categories: values.categories ?? [],
      reminders:
        values.due && reminderMinutes >= 0
          ? [{ method: 'popup', minutes_before: reminderMinutes }]
          : [],
    }
    if (!isEdit && draft?.parentUid) {
      body.related_to = buildParentRelation(draft.parentUid)
    }

    await onSubmit({
      calendarKey: values.calendar_key,
      body,
      taskKey: task?.key ?? task?.id ?? undefined,
    })
    onClose()
  })

  const priorityLabels = {
    none: t('priority.none.string'),
    high: t('priority.high.string'),
    medium: t('priority.medium.string'),
    low: t('priority.low.string'),
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className={formDialogContentClassName('lg')}>
        <Form {...form}>
          {/* The title field is the header: what you type names the task. */}
          <DialogHeader className={formDialogHeaderClassName}>
            <DialogTitle className="sr-only">
              {isEdit
                ? t('form.edit_title.string')
                : t('form.create_title.string')}
            </DialogTitle>
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">
                    {t('form.title.string')}
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      rows={1}
                      autoFocus
                      maxLength={CALENDAR_EVENT_TITLE_MAX_LENGTH}
                      placeholder={t('form_title_placeholder.string')}
                      onChange={(event) =>
                        field.onChange(event.target.value.replace(/\n/g, ''))
                      }
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          void handleSubmit()
                        }
                      }}
                      className="field-sizing-content min-h-0 resize-none rounded-none border-0 bg-transparent p-0 pr-8 text-xl font-semibold tracking-tight shadow-none focus-visible:ring-0 md:text-xl dark:bg-transparent"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </DialogHeader>

          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
            data-testid="task-form"
          >
            <div className={formDialogBodyClassName}>
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="sr-only">
                      {t('form.description.string')}
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value ?? ''}
                        rows={3}
                        maxLength={CALENDAR_EVENT_DESCRIPTION_MAX_LENGTH}
                        placeholder={t('form_description_placeholder.string')}
                        className="bg-muted/40 field-sizing-content min-h-20 resize-none border-0 shadow-none"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="due"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel>{t('form.due.string')}</FormLabel>
                      <FormControl>
                        <DateTimePicker
                          value={field.value ?? ''}
                          onChange={field.onChange}
                          shortcuts
                          aria-invalid={Boolean(fieldState.error)}
                          data-testid="task-form-due"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('form.priority.string')}</FormLabel>
                      <Select
                        value={String(field.value ?? 0)}
                        onValueChange={(v) => field.onChange(Number(v))}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="task-form-priority">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {PRIORITY_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              <span className="inline-flex items-center gap-2">
                                <Flag
                                  className={cn(
                                    'h-3.5 w-3.5',
                                    getPriorityFlagClassName(
                                      getPriorityLevel(Number(option.value))
                                    )
                                  )}
                                  aria-hidden
                                />
                                {priorityLabels[option.key]}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="calendar_key"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('form.calendar.string')}</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={isEdit}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {calendars.map((cal) => {
                            const key = cal.key ?? cal.id ?? ''
                            return (
                              <SelectItem key={key} value={key}>
                                <span className="inline-flex items-center gap-2">
                                  <span
                                    className="h-2.5 w-2.5 rounded-full"
                                    style={{
                                      backgroundColor:
                                        cal.color ?? DEFAULT_CALENDAR_COLOR,
                                    }}
                                    aria-hidden
                                  />
                                  {cal.name}
                                </span>
                              </SelectItem>
                            )
                          })}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="reminder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('detail.properties.reminder.string')}
                      </FormLabel>
                      {due ? (
                        <ReminderPicker
                          value={field.value ?? NO_REMINDER}
                          onChange={field.onChange}
                        />
                      ) : (
                        <p className="text-muted-foreground flex h-9 items-center text-xs">
                          {t('detail.reminder_needs_due.string')}
                        </p>
                      )}
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="categories"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('form.labels.string')}</FormLabel>
                    <FormControl>
                      <TaskLabelsInput
                        value={field.value ?? []}
                        onChange={field.onChange}
                        suggestions={labelSuggestions}
                        className="border-input rounded-md border px-2 py-1"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <Collapsible open={moreOpen} onOpenChange={setMoreOpen}>
                <CollapsibleTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground -ml-2 gap-1"
                    data-testid="task-form-more"
                  >
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 transition-transform',
                        moreOpen && 'rotate-180'
                      )}
                      aria-hidden
                    />
                    {t('form_more_options.string')}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-4 pt-2">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="date_start"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('form.date_start.string')}</FormLabel>
                          <FormControl>
                            <DateTimePicker
                              value={field.value ?? ''}
                              onChange={field.onChange}
                              shortcuts
                              data-testid="task-form-start"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('form.status.string')}</FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <FormControl>
                              <SelectTrigger data-testid="task-form-status">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {taskStatuses.map((s) => (
                                <SelectItem key={s} value={s}>
                                  {t(`status.${s}.string`)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                  </div>

                  {status === 'in_process' && (
                    <FormField
                      control={form.control}
                      name="percent_complete"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <TaskProgressField
                              value={field.value ?? 0}
                              onChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  )}
                </CollapsibleContent>
              </Collapsible>
            </div>

            <div className={formDialogFooterClassName}>
              <Button type="button" variant="outline" onClick={onClose}>
                {t('form.cancel.string')}
              </Button>
              <Button type="submit">{t('form.save.string')}</Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

export default memo(TaskForm)
