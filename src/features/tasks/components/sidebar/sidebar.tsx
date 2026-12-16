'use client'

import IconRail from '@/components/sidebar/icon-rail'
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { useGetCalendarsQuery } from '@/features/calendars'
import { DEFAULT_CALENDAR_COLOR } from '@/features/calendars/calendars-types'
import { isPersonalCalendar } from '@/features/calendars/utils/calendar-source-type'
import { useIsIconRail } from '@/hooks/use-is-icon-rail'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { cn } from '@/lib/utils'
import {
  Ban,
  CalendarClock,
  CalendarDays,
  Check,
  CircleDot,
  Clock,
  ListTodo,
  Tag,
  type LucideIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useMemo } from 'react'
import { useTasksSource } from '../../hooks/use-tasks-source'
import {
  selectTasksUi,
  setCalendarFilter,
  setCategoryFilter,
  setStatusFilter,
} from '../../store/tasks-ui-slice'
import type { TaskListFilter } from '../../tasks-types'
import { taskMatchesListFilter } from '../../utils/task-list-filter'
import TaskOverdueCountBadge from '../task-overdue-count-badge'
import CollapsibleSection from './collapsible-section'
import CreateTaskOpener from './create-task-opener'
import {
  tasksSidebarMenuButtonClassName,
  tasksSidebarMenuCountClassName,
  tasksSidebarMenuIconClassName,
  tasksSidebarMenuLabelRowClassName,
} from './sidebar-menu-button-classes'
import TasksSidebarSkeleton from './skeleton'

type SmartView = {
  id: TaskListFilter
  label: string
  icon: LucideIcon
  showCount: boolean
  destructiveBadge?: boolean
  /** Archive views, looked at less often: drawn lighter. */
  muted?: boolean
}

function ViewCount({
  count,
  destructive,
}: {
  count: number
  destructive?: boolean
}) {
  if (count <= 0) return null

  if (destructive) {
    return <TaskOverdueCountBadge count={count} />
  }

  return <span className={tasksSidebarMenuCountClassName}>{count}</span>
}

function TasksSidebar() {
  const t = useTranslations('TASKS')
  const dispatch = useAppDispatch()
  const { statusFilter, selectedCalendarKey, selectedCategory } =
    useAppSelector(selectTasksUi)
  const { tasks, isLoading: tasksLoading } = useTasksSource()
  const { data: allCalendars = [], isLoading: calendarsLoading } =
    useGetCalendarsQuery()
  // Calendars that can hold tasks (writable), or already hold some.
  const calendars = useMemo(() => {
    const withTasks = new Set(
      (tasks ?? []).map((task) => task.calendar_key ?? task.calendar_id)
    )
    return allCalendars.filter(
      (calendar) =>
        isPersonalCalendar(calendar) ||
        withTasks.has(calendar.key ?? calendar.id)
    )
  }, [allCalendars, tasks])

  /** Labels in use, with the number of open tasks carrying each. */
  const labels = useMemo(() => {
    const counts = new Map<string, number>()
    for (const task of tasks ?? []) {
      const open = taskMatchesListFilter(task, 'all')
      for (const label of task.categories ?? []) {
        counts.set(label, (counts.get(label) ?? 0) + (open ? 1 : 0))
      }
    }
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [tasks])
  // Icon rail (desktop, collapsed): views and calendars, split by a line.
  const isIconRail = useIsIconRail()

  const counts = useMemo(() => {
    const all = tasks ?? []
    const countFor = (filter: TaskListFilter) =>
      all.filter((task) => taskMatchesListFilter(task, filter)).length

    return {
      all: countFor('all'),
      today: countFor('today'),
      upcoming: countFor('upcoming'),
      overdue: countFor('overdue'),
      in_process: countFor('in_process'),
    }
  }, [tasks])

  /** Open tasks, by due date. */
  const smartViews: SmartView[] = useMemo(
    () => [
      {
        id: 'all',
        label: t('sidebar.smart_views.all.string'),
        icon: ListTodo,
        showCount: true,
      },
      {
        id: 'overdue',
        label: t('sidebar.smart_views.overdue.string'),
        icon: Clock,
        showCount: true,
        destructiveBadge: true,
      },
      {
        id: 'today',
        label: t('sidebar.smart_views.today.string'),
        icon: CalendarClock,
        showCount: true,
      },
      {
        id: 'upcoming',
        label: t('sidebar.smart_views.upcoming.string'),
        icon: CalendarDays,
        showCount: true,
      },
    ],
    [t]
  )

  /** One status each. */
  const statusViews: SmartView[] = useMemo(
    () => [
      {
        id: 'in_process',
        label: t('sidebar.smart_views.in_process.string'),
        icon: CircleDot,
        showCount: true,
      },
      {
        id: 'completed',
        label: t('sidebar.smart_views.completed.string'),
        icon: Check,
        showCount: false,
        muted: true,
      },
      {
        id: 'cancelled',
        label: t('sidebar.smart_views.cancelled.string'),
        icon: Ban,
        showCount: false,
        muted: true,
      },
    ],
    [t]
  )

  if (tasksLoading || calendarsLoading) {
    return <TasksSidebarSkeleton />
  }

  const renderView = (view: SmartView) => {
    const Icon = view.icon
    const count = view.showCount ? counts[view.id as keyof typeof counts] : 0
    return (
      <SidebarMenuItem key={view.id}>
        <SidebarMenuButton
          className={cn(
            tasksSidebarMenuButtonClassName,
            view.muted &&
              'opacity-70 hover:opacity-100 data-[active=true]:opacity-100'
          )}
          isActive={statusFilter === view.id}
          onClick={() => dispatch(setStatusFilter(view.id))}
          tooltip={view.label}
          title={view.label}
        >
          <Icon className={tasksSidebarMenuIconClassName} />
          <div className={tasksSidebarMenuLabelRowClassName}>
            <span className="min-w-0 shrink truncate leading-none">
              {view.label}
            </span>
            {view.showCount && (
              <ViewCount count={count} destructive={view.destructiveBadge} />
            )}
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }
  const smartViewItems = smartViews.map(renderView)
  const statusViewItems = statusViews.map(renderView)

  const calendarItems = calendars.map((calendar) => {
    const key = calendar.key ?? calendar.id ?? ''
    const isSelected = selectedCalendarKey === key
    return (
      <SidebarMenuItem key={key}>
        <SidebarMenuButton
          className={tasksSidebarMenuButtonClassName}
          isActive={isSelected}
          onClick={() => dispatch(setCalendarFilter(isSelected ? null : key))}
          tooltip={calendar.name}
          title={calendar.name}
          aria-pressed={isSelected}
        >
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{
              backgroundColor: calendar.color ?? DEFAULT_CALENDAR_COLOR,
            }}
            aria-hidden
          />
          <div className={tasksSidebarMenuLabelRowClassName}>
            <span className="min-w-0 shrink truncate text-sm leading-none">
              {calendar.name}
            </span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  })

  const labelItems = labels.map(([label, count]) => {
    const isSelected = selectedCategory === label
    return (
      <SidebarMenuItem key={`label-${label}`}>
        <SidebarMenuButton
          className={tasksSidebarMenuButtonClassName}
          isActive={isSelected}
          onClick={() => dispatch(setCategoryFilter(isSelected ? null : label))}
          tooltip={label}
          title={label}
          aria-pressed={isSelected}
        >
          <Tag className={tasksSidebarMenuIconClassName} />
          <div className={tasksSidebarMenuLabelRowClassName}>
            <span className="min-w-0 shrink truncate text-sm leading-none">
              {label}
            </span>
            <ViewCount count={count} />
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  })

  const createTaskGroup = (
    <SidebarGroup className="sticky top-0 z-10 ml-0 px-2 pt-2 pb-1 group-data-[collapsible=icon]:p-0">
      <SidebarMenu>
        <SidebarMenuItem>
          <CreateTaskOpener />
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  )

  if (isIconRail) {
    return (
      <>
        {createTaskGroup}
        <IconRail
          sections={[
            smartViewItems,
            statusViewItems,
            calendarItems,
            labelItems,
          ].filter((section) => section.length > 0)}
          moreLabel={(count) => t('sidebar.railMore.string', { count })}
        />
      </>
    )
  }

  return (
    <>
      {createTaskGroup}

      <SidebarGroup className="scrollbar-thin-gray min-h-0 flex-1 overflow-y-auto pb-4 [scrollbar-gutter:auto]! group-data-[collapsible=icon]:p-0">
        <SidebarGroupLabel>
          {t('sidebar.smart_views.title.string')}
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>{smartViewItems}</SidebarMenu>
        </SidebarGroupContent>

        <SidebarGroupLabel className="mt-2">
          {t('sidebar.status_views.title.string')}
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>{statusViewItems}</SidebarMenu>
        </SidebarGroupContent>

        {calendarItems.length > 0 && (
          <CollapsibleSection
            title={t('sidebar.calendars.title.string')}
            className="mt-2"
          >
            <SidebarMenu>{calendarItems}</SidebarMenu>
          </CollapsibleSection>
        )}

        {labelItems.length > 0 && (
          <CollapsibleSection
            title={t('sidebar.labels.title.string')}
            className="mt-2"
          >
            <SidebarMenu>{labelItems}</SidebarMenu>
          </CollapsibleSection>
        )}
      </SidebarGroup>
    </>
  )
}

export default memo(TasksSidebar)
