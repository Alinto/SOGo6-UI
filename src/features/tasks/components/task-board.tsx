'use client'

import { useDndAccessibility } from '@/components/dnd/use-dnd-accessibility'
import type { Calendar } from '@/features/calendars/calendars-types'
import { focusIfLost } from '@/lib/a11y/focus'
import { cn } from '@/lib/utils'
import {
  DndContext,
  DragOverlay,
  KeyboardCode,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core'
import { ListChecks } from 'lucide-react'
import { useTranslations } from 'next-intl'
import {
  memo,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Task, TaskStatus } from '../tasks-types'
import { getTaskPermissions } from '../utils/task-permissions'
import { getDisplayTaskProgress } from '../utils/task-progress'
import { getTaskUid, type SubtaskProgress } from '../utils/task-relations'
import TaskLabelBadges from './labels/task-label-badges'
import TaskCalendarDot from './task-calendar-dot'
import TaskDueChip from './task-due-chip'
import TaskPriorityFlag from './task-priority-flag'
import TaskProgressBar from './task-progress-bar'

const COLUMNS: TaskStatus[] = ['needs_action', 'in_process', 'completed']

/** Pixels the pointer must move before a press becomes a drag (keeps clicks). */
const DRAG_ACTIVATION_DISTANCE = 6

/** Left and right arrows move a card one column at a time. */
const nextColumnCoordinates: KeyboardCoordinateGetter = (
  event,
  { context: { collisionRect, droppableRects, over } }
) => {
  const step =
    event.code === KeyboardCode.Right
      ? 1
      : event.code === KeyboardCode.Left
        ? -1
        : 0
  if (!step) return undefined
  event.preventDefault()

  const columns = COLUMNS.map((status) => `column-${status}`)
  const current = over ? columns.indexOf(String(over.id)) : 0
  const rect = droppableRects.get(columns[current + step] ?? '')
  if (!rect) return undefined
  return { x: rect.left, y: collisionRect?.top ?? rect.top }
}

/** Most label badges on a card; the rest are counted (`+N`). */
const MAX_CARD_LABELS = 3

type TaskBoardProps = {
  tasks: Task[]
  calendars: Calendar[]
  subtaskProgress?: Map<string, SubtaskProgress>
  activeTaskKey?: string | null
  onOpen: (taskKey: string) => void
  onChangeStatus: (task: Task, status: TaskStatus) => void
}

function columnOf(task: Task): TaskStatus {
  if (task.status === 'in_process') return 'in_process'
  if (task.status === 'completed' || task.status === 'cancelled') {
    return 'completed'
  }
  return 'needs_action'
}

function BoardCard({
  task,
  calendars,
  subtaskProgress,
  isActive = false,
  isOverlay = false,
  onOpen,
}: {
  task: Task
  calendars: Calendar[]
  subtaskProgress?: SubtaskProgress
  isActive?: boolean
  isOverlay?: boolean
  onOpen?: (taskKey: string) => void
}) {
  const t = useTranslations('TASKS')
  const taskKey = task.key ?? task.id ?? ''
  const calendar = calendars.find(
    (c) => (c.key ?? c.id) === (task.calendar_key ?? task.calendar_id)
  )
  // Moving a card changes the task status: only with the right to modify it.
  const { canModify } = getTaskPermissions(task, calendar)
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: taskKey,
    data: { task },
    disabled: isOverlay || !canModify,
  })
  const nameId = useId()
  const calendarId = useId()
  const labelsId = useId()
  const detailsId = useId()
  const hintId = useId()
  const progress = getDisplayTaskProgress(task)
  const isDone = task.status === 'completed' || task.status === 'cancelled'

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      {...(isOverlay ? {} : attributes)}
      {...(isOverlay ? {} : listeners)}
      {...(isOverlay
        ? {}
        : {
            'data-task-open': '',
            'data-task-card': taskKey,
            'aria-labelledby': nameId,
            'aria-describedby': `${calendarId} ${labelsId} ${detailsId} ${hintId}`,
            'aria-current': isActive || undefined,
            // dnd-kit's own is in English.
            'aria-roledescription': undefined,
          })}
      onKeyDown={(event) => {
        // Enter opens the task, unless the card is being moved: it drops it.
        if (event.key === 'Enter' && !isDragging) {
          event.preventDefault()
          if (taskKey) onOpen?.(taskKey)
          return
        }
        listeners?.onKeyDown?.(event)
      }}
      onClick={() => taskKey && onOpen?.(taskKey)}
      data-testid={isOverlay ? undefined : `task-card-${taskKey}`}
      className={cn(
        'bg-card border-border space-y-2 rounded-lg border p-3 text-left shadow-xs transition-shadow hover:shadow-md',
        canModify ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
        'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
        isDragging && 'opacity-40',
        isOverlay && 'rotate-1 shadow-lg',
        isActive && 'ring-primary/50 ring-2'
      )}
    >
      <div className="flex items-start gap-2">
        {calendar && (
          <TaskCalendarDot
            id={calendarId}
            name={calendar.name}
            color={calendar.color}
            className="mt-1"
          />
        )}
        <div id={nameId} className="flex min-w-0 flex-1 items-start gap-2">
          <TaskPriorityFlag
            priority={task.priority}
            className="mt-0.5 shrink-0"
          />
          <p
            className={cn(
              'min-w-0 flex-1 text-sm font-medium break-words',
              isDone && 'text-muted-foreground line-through'
            )}
          >
            {task.title}
          </p>
        </div>
      </div>

      {task.status === 'in_process' && progress !== null && (
        <TaskProgressBar value={progress} />
      )}

      <div id={labelsId} className="empty:hidden">
        <TaskLabelBadges categories={task.categories} max={MAX_CARD_LABELS} />
      </div>

      <div
        id={detailsId}
        className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs"
      >
        <TaskDueChip due={task.due} isDone={isDone} />
        {subtaskProgress && subtaskProgress.total > 0 && (
          <span className="inline-flex items-center gap-1">
            <ListChecks className="h-3.5 w-3.5" aria-hidden />
            {t('subtasks_short.string', {
              done: subtaskProgress.done,
              total: subtaskProgress.total,
            })}
          </span>
        )}
      </div>
      <span id={hintId} className="sr-only">
        {t('board.move_hint.string')}
      </span>
    </div>
  )
}

function BoardColumn({
  status,
  title,
  count,
  children,
}: {
  status: TaskStatus
  title: string
  count: number
  children: ReactNode
}) {
  const t = useTranslations('TASKS')
  const { isOver, setNodeRef } = useDroppable({ id: `column-${status}` })

  return (
    <section
      ref={setNodeRef}
      aria-label={title}
      data-testid={`task-board-column-${status}`}
      className={cn(
        'bg-muted/40 flex min-h-48 w-72 shrink-0 flex-col gap-2 rounded-xl p-2 transition-colors md:w-auto md:min-w-0 md:flex-1',
        isOver && 'bg-primary/10 ring-primary/30 ring-2'
      )}
    >
      <h2 className="text-muted-foreground flex items-center gap-2 px-1.5 pt-1 text-xs font-semibold tracking-wide uppercase">
        {title}
        <span className="bg-background rounded-full px-1.5 py-0.5 font-normal">
          {count}
        </span>
      </h2>
      <div className="flex flex-col gap-2">
        {children}
        {count === 0 && (
          <p className="text-muted-foreground border-border rounded-lg border border-dashed px-3 py-6 text-center text-xs">
            {t('board.empty.string')}
          </p>
        )}
      </div>
    </section>
  )
}

function TaskBoard({
  tasks,
  calendars,
  subtaskProgress,
  activeTaskKey = null,
  onOpen,
  onChangeStatus,
}: TaskBoardProps) {
  const t = useTranslations('TASKS')
  const [dragged, setDragged] = useState<Task | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: DRAG_ACTIVATION_DISTANCE },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: nextColumnCoordinates,
      // Enter opens the card.
      keyboardCodes: {
        start: [KeyboardCode.Space],
        cancel: [KeyboardCode.Esc],
        end: [KeyboardCode.Space, KeyboardCode.Enter],
      },
    })
  )

  const columns = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      needs_action: [],
      in_process: [],
      completed: [],
      cancelled: [],
    }
    tasks.forEach((task) => map[columnOf(task)].push(task))
    return map
  }, [tasks])

  const titles: Record<TaskStatus, string> = {
    needs_action: t('status.needs_action.string'),
    in_process: t('status.in_process.string'),
    completed: t('status.completed.string'),
    cancelled: t('status.cancelled.string'),
  }

  const accessibility = useDndAccessibility({
    getName: (id) =>
      tasks.find((task) => (task.key ?? task.id) === id)?.title ?? '',
    getTargetName: (id) =>
      titles[String(id).replace('column-', '') as TaskStatus],
  })

  // The card is created anew in its column: the focus follows it.
  const movedRef = useRef<{ key: string; status: TaskStatus } | null>(null)
  useEffect(() => {
    const moved = movedRef.current
    if (!moved) return
    const isMoved = columns[moved.status].some(
      (task) => (task.key ?? task.id) === moved.key
    )
    if (!isMoved) return
    movedRef.current = null
    focusIfLost(() =>
      document.querySelector<HTMLElement>(
        `[data-task-card="${CSS.escape(moved.key)}"]`
      )
    )
  }, [columns])

  const handleDragStart = (event: DragStartEvent) => {
    setDragged((event.active.data.current?.task as Task) ?? null)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setDragged(null)
    const task = event.active.data.current?.task as Task | undefined
    const overId = event.over?.id
    if (!task || typeof overId !== 'string') return
    const status = overId.replace('column-', '') as TaskStatus
    if (columnOf(task) !== status) {
      movedRef.current = { key: String(event.active.id), status }
      onChangeStatus(task, status)
    }
  }

  return (
    <DndContext
      sensors={sensors}
      accessibility={accessibility}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setDragged(null)}
    >
      <div
        className="flex h-full min-h-0 gap-3 overflow-x-auto pb-2"
        data-testid="task-board"
      >
        {COLUMNS.map((status) => (
          <BoardColumn
            key={status}
            status={status}
            title={titles[status]}
            count={columns[status].length}
          >
            {columns[status].map((task) => {
              const uid = getTaskUid(task)
              const key = task.key ?? task.id ?? ''
              return (
                <BoardCard
                  key={key}
                  task={task}
                  calendars={calendars}
                  subtaskProgress={uid ? subtaskProgress?.get(uid) : undefined}
                  isActive={activeTaskKey === key}
                  onOpen={onOpen}
                />
              )
            })}
          </BoardColumn>
        ))}
      </div>
      <DragOverlay>
        {dragged && (
          <BoardCard task={dragged} calendars={calendars} isOverlay />
        )}
      </DragOverlay>
    </DndContext>
  )
}

export default memo(TaskBoard)
