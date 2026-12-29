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
import type { Calendar } from '@/features/calendars/calendars-types'
import SidebarItem from '@/features/calendars/components/sidebar/sidebar-item'
import { groupCalendarsBySection } from '@/features/calendars/utils/calendar-columns'
import { useIsIconRail } from '@/hooks/use-is-icon-rail'
import { useIsOtherOwner } from '@/hooks/use-is-other-owner'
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
  type LucideIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useMemo } from 'react'
import { useTasksSource } from '../../hooks/use-tasks-source'
import { selectTasksUi, setStatusFilter } from '../../store/tasks-ui-slice'
import type { TaskListFilter } from '../../tasks-types'
import { taskMatchesListFilter } from '../../utils/task-list-filter'
import TaskLabelsFilter from '../labels/task-labels-filter'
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
  const tc = useTranslations('CALENDARS')
  const { statusFilter } = useAppSelector(selectTasksUi)
  const { tasks, isLoading: tasksLoading } = useTasksSource()
  const { data: allCalendars, isLoading: calendarsLoading } =
    useGetCalendarsQuery()
  const isOtherOwner = useIsOtherOwner()
  // All the calendars, in the sections of the calendar view. Their checkbox
  // is the display setting shared with it: the server only returns the tasks
  // of the checked calendars.
  const calendarSections = useMemo(() => {
    const { personals, shared, subscriptions } = groupCalendarsBySection(
      allCalendars,
      isOtherOwner
    )
    return [
      {
        id: 'personals',
        title: tc('sidebar.personals.string'),
        calendars: personals,
      },
      { id: 'shared', title: tc('sidebar.shared.string'), calendars: shared },
      {
        id: 'subscriptions',
        title: tc('sidebar.subscriptions.string'),
        calendars: subscriptions,
      },
    ].filter((section) => section.calendars.length > 0)
  }, [allCalendars, isOtherOwner, tc])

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

  const renderCalendar = (calendar: Calendar, section: string) => (
    <SidebarItem
      key={calendar.key ?? calendar.id}
      icon="calendar"
      id={calendar.key ?? calendar.id ?? ''}
      calendarKey={calendar.key ?? calendar.id}
      sourceType={calendar.source_type}
      name={calendar.name}
      color={calendar.color}
      description={calendar.description}
      owner={section === 'shared' ? calendar.owner : undefined}
      isShared={section === 'shared' ? true : undefined}
      // Managing the calendars stays in the calendar view.
      disableActions
      onClick={() => {}}
    />
  )
  const calendarItems = calendarSections.flatMap((section) =>
    section.calendars.map((calendar) => renderCalendar(calendar, section.id))
  )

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
          sections={[smartViewItems, statusViewItems, calendarItems].filter(
            (section) => section.length > 0
          )}
          moreLabel={(count) => t('sidebar.railMore.string', { count })}
        />
      </>
    )
  }

  return (
    <>
      {createTaskGroup}

      {/* Views and calendars, then the label filter (its own group, as in the
          calendar and contacts), scrolling together. */}
      <div className="scrollbar-thin-gray min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:auto]!">
        <SidebarGroup className="group-data-[collapsible=icon]:p-0">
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

          {calendarSections.map((section) => (
            <CollapsibleSection
              key={section.id}
              title={section.title}
              className="mt-2"
            >
              <SidebarMenu>
                {section.calendars.map((calendar) =>
                  renderCalendar(calendar, section.id)
                )}
              </SidebarMenu>
            </CollapsibleSection>
          ))}
        </SidebarGroup>

        <TaskLabelsFilter />
      </div>
    </>
  )
}

export default memo(TasksSidebar)
