'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { CalendarLabelsProvider } from '@/features/calendars/components/labels/calendar-labels-context'
import { useCalendarLabelDisplayName } from '@/features/calendars/hooks/use-calendar-label-display-name'
import { useCalendarLabelOptions } from '@/features/calendars/hooks/use-calendar-label-options'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useTranslations } from 'next-intl'
import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { useTaskPanelFocus } from '../hooks/use-task-panel-focus'
import { useTaskSelection } from '../hooks/use-task-selection'
import { useTaskShortcuts } from '../hooks/use-task-shortcuts'
import { useTaskState } from '../hooks/use-task-state'
import type {
  Task,
  TaskListFilter,
  TaskStatus,
  TaskUpdateBody,
} from '../tasks-types'
import { isMixedStatusView } from '../utils/task-list-filter'
import { getTaskPermissionsIn } from '../utils/task-permissions'
import { statusChangeBody } from '../utils/task-status'
import TaskBoard from './task-board'
import TaskDetailPanel from './task-detail-panel'
import TaskList from './task-list'
import TaskQuickAdd, { TASK_QUICK_ADD_INPUT_ID } from './task-quick-add'
import TaskSelectionToolbar from './task-selection-toolbar'
import TasksToolbar from './tasks-toolbar'

const PANEL_SIDE_BY_SIDE_QUERY = '(min-width: 1280px)'

function TasksPage() {
  const t = useTranslations('TASKS')
  // Below xl the list would get too narrow next to the panel: use a sheet.
  const hasRoomForPanel = useMediaQuery(PANEL_SIDE_BY_SIDE_QUERY)
  const {
    tasks,
    allTasks,
    groups,
    subtaskProgress,
    openCount,
    emptyVariant,
    isLoading,
    isFetching,
    isError,
    refetch,
    calendars,
    defaultTaskCalendar,
    ui,
    handleToggleComplete,
    createTask,
    updateTask,
    deleteTask,
    openCreateForm,
    openTask,
  } = useTaskState()
  // Tasks share the calendar labels: one read of the preferences for the view.
  const { labels: preferenceLabels } = useCalendarLabelOptions()
  const labelDisplayName = useCalendarLabelDisplayName()

  const {
    selectionMode,
    selectedTaskKeys,
    allSelected,
    someSelected,
    bulkActionIsReopen,
    modifiableCount,
    deletableCount,
    handleEnterSelectionMode,
    handleExitSelectionMode,
    handleToggleTaskSelection,
    handleSelectAll,
    handleBulkComplete,
    handleBulkDelete,
  } = useTaskSelection(tasks, calendars)

  const [deleteKey, setDeleteKey] = useState<string | null>(null)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const openTaskKey = ui.selectedTaskKey
  // Board columns are statuses: only offered in views mixing several.
  const isBoard = ui.viewMode === 'board' && isMixedStatusView(ui.statusFilter)

  const viewTitle = useMemo(() => {
    const labels: Record<TaskListFilter, string> = {
      all: t('sidebar.smart_views.all.string'),
      today: t('sidebar.smart_views.today.string'),
      upcoming: t('sidebar.smart_views.upcoming.string'),
      overdue: t('sidebar.smart_views.overdue.string'),
      in_process: t('sidebar.smart_views.in_process.string'),
      completed: t('sidebar.smart_views.completed.string'),
      cancelled: t('sidebar.smart_views.cancelled.string'),
    }
    return labels[ui.statusFilter]
  }, [t, ui.statusFilter])

  const subtitle = useMemo(() => {
    let count = t('toolbar.count.string', { count: openCount })
    if (ui.statusFilter === 'completed') {
      count = t('toolbar.completed_count.string', { count: tasks.length })
    } else if (ui.statusFilter === 'cancelled') {
      count = t('toolbar.cancelled_count.string', { count: tasks.length })
    }
    const parts = [count]
    if (ui.labelFilter.length > 0) {
      parts.push(
        ui.labelFilter.map((name) => labelDisplayName({ name })).join(', ')
      )
    }
    return parts.join(' · ')
  }, [
    labelDisplayName,
    openCount,
    t,
    tasks.length,
    ui.labelFilter,
    ui.statusFilter,
  ])

  const handleCreate = useCallback(
    (values: Parameters<typeof createTask>[0]) => createTask(values).unwrap(),
    [createTask]
  )

  const handleUpdate = useCallback(
    (taskKey: string, body: TaskUpdateBody) =>
      updateTask({ taskKey, body, silentSuccess: true }).unwrap(),
    [updateTask]
  )

  const handleChangeStatus = useCallback(
    (task: Task, status: TaskStatus) => {
      const taskKey = task.key ?? task.id
      if (!taskKey) return
      void updateTask({
        taskKey,
        body: statusChangeBody(status, task.percent_complete),
        silentSuccess: true,
      })
    },
    [updateTask]
  )

  const closePanel = useCallback(() => openTask(null), [openTask])

  const focusQuickAdd = useCallback(() => {
    const input = document.getElementById(TASK_QUICK_ADD_INPUT_ID)
    if (input) input.focus()
    else openCreateForm()
  }, [openCreateForm])

  const openTaskData = useMemo(
    () =>
      openTaskKey
        ? (allTasks.find((task) => (task.key ?? task.id) === openTaskKey) ??
          null)
        : null,
    [allTasks, openTaskKey]
  )

  // The open task left the list (calendar unchecked, search, deleted
  // elsewhere): close its panel rather than say it no longer exists.
  const isOpenTaskGone =
    Boolean(openTaskKey) &&
    !openTaskData &&
    !isLoading &&
    !isFetching &&
    !isError
  useEffect(() => {
    if (isOpenTaskGone) closePanel()
  }, [closePanel, isOpenTaskGone])

  const canToggleOpenTask =
    openTaskData !== null &&
    getTaskPermissionsIn(openTaskData, calendars).canModify

  useTaskShortcuts({
    onNew: focusQuickAdd,
    onSearch: () => {
      const search = document.querySelector<HTMLInputElement>(
        '[data-testid="tasks-search"]'
      )
      search?.focus()
    },
    onToggleOpenTask: canToggleOpenTask
      ? () => void handleToggleComplete(openTaskData)
      : undefined,
    onEscape: () => {
      if (selectionMode) handleExitSelectionMode()
      else if (openTaskKey) closePanel()
    },
  })

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteKey) return
    await deleteTask(deleteKey).unwrap()
    if (deleteKey === openTaskKey) closePanel()
    setDeleteKey(null)
  }, [closePanel, deleteKey, deleteTask, openTaskKey])

  const handleConfirmBulkDelete = useCallback(async () => {
    await handleBulkDelete()
    setBulkDeleteOpen(false)
  }, [handleBulkDelete])

  const panelRef = useTaskPanelFocus(openTaskKey, hasRoomForPanel)

  const detailPanel = openTaskKey ? (
    <TaskDetailPanel
      taskKey={openTaskKey}
      allTasks={allTasks}
      calendars={calendars}
      onClose={closePanel}
      onOpenTask={openTask}
      onDelete={setDeleteKey}
      onToggleComplete={handleToggleComplete}
      onUpdate={handleUpdate}
      onCreate={handleCreate}
    />
  ) : null

  return (
    <CalendarLabelsProvider labels={preferenceLabels}>
      <div className="flex h-full min-h-0" data-testid="tasks-page">
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Same width in list and board views, so the view switch stays put. */}
          <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col gap-4 p-4 md:p-6">
            {selectionMode ? (
              <TaskSelectionToolbar
                selectionMode
                selectedCount={selectedTaskKeys.length}
                modifiableCount={modifiableCount}
                deletableCount={deletableCount}
                allSelected={allSelected}
                someSelected={someSelected}
                bulkActionIsReopen={bulkActionIsReopen}
                canSelect={!isLoading && tasks.length > 0}
                onEnterSelectionMode={handleEnterSelectionMode}
                onExitSelectionMode={handleExitSelectionMode}
                onSelectAll={handleSelectAll}
                onBulkComplete={handleBulkComplete}
                onBulkDelete={() => setBulkDeleteOpen(true)}
              />
            ) : (
              <TasksToolbar
                title={viewTitle}
                subtitle={subtitle}
                canSelect={!isLoading && tasks.length > 0}
                onEnterSelectionMode={handleEnterSelectionMode}
              />
            )}

            {!selectionMode && !isLoading && !isError && (
              <TaskQuickAdd
                calendar={defaultTaskCalendar}
                statusFilter={ui.statusFilter}
                labelFilter={ui.labelFilter}
                onCreate={handleCreate}
              />
            )}

            <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
              {isBoard && !isLoading && !isError && tasks.length > 0 ? (
                <TaskBoard
                  tasks={tasks}
                  calendars={calendars}
                  subtaskProgress={subtaskProgress}
                  activeTaskKey={openTaskKey}
                  onOpen={openTask}
                  onChangeStatus={handleChangeStatus}
                />
              ) : (
                <TaskList
                  groups={groups}
                  calendars={calendars}
                  isLoading={isLoading}
                  isError={isError}
                  onRetry={refetch}
                  onToggleComplete={handleToggleComplete}
                  onEdit={openTask}
                  onDelete={setDeleteKey}
                  onCreateClick={focusQuickAdd}
                  emptyVariant={emptyVariant}
                  activeTaskKey={openTaskKey}
                  subtaskProgress={subtaskProgress}
                  selectionMode={selectionMode}
                  selectedTaskKeys={selectedTaskKeys}
                  onToggleSelection={handleToggleTaskSelection}
                />
              )}
            </div>
          </div>
        </div>

        {hasRoomForPanel && detailPanel && (
          <div
            ref={panelRef}
            className="bg-background w-[420px] shrink-0 border-l 2xl:w-[460px]"
          >
            {detailPanel}
          </div>
        )}

        {!hasRoomForPanel && (
          <Sheet
            open={Boolean(openTaskKey)}
            onOpenChange={(open) => !open && closePanel()}
          >
            <SheetContent side="right" className="w-full p-0 sm:max-w-md">
              <SheetTitle className="sr-only">
                {openTaskData?.title ?? viewTitle}
              </SheetTitle>
              {detailPanel}
            </SheetContent>
          </Sheet>
        )}

        <AlertDialog
          open={deleteKey !== null}
          onOpenChange={(open) => !open && setDeleteKey(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t('delete_dialog.title.string')}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t('delete_dialog.description.string')}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>
                {t('delete_dialog.cancel.string')}
              </AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmDelete}>
                {t('delete_dialog.confirm.string')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t('selection.delete_dialog.title.string')}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t('selection.delete_dialog.description.string', {
                  count: deletableCount,
                })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>
                {t('selection.delete_dialog.cancel.string')}
              </AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmBulkDelete}>
                {t('selection.delete_dialog.confirm.string')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </CalendarLabelsProvider>
  )
}

export default memo(TasksPage)
