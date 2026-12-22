'use client'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { CheckSquare, Columns3, List, SlidersHorizontal } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo } from 'react'
import {
  selectTasksUi,
  setGroupBy,
  setShowCompleted,
  setSortBy,
  setViewMode,
} from '../store/tasks-ui-slice'
import type { TaskGroupBy, TaskSortBy, TaskViewMode } from '../tasks-types'
import { isMixedStatusView } from '../utils/task-list-filter'

type TasksToolbarProps = {
  title: string
  subtitle: string
  canSelect: boolean
  onEnterSelectionMode: () => void
}

function TasksToolbar({
  title,
  subtitle,
  canSelect,
  onEnterSelectionMode,
}: TasksToolbarProps) {
  const t = useTranslations('TASKS')
  const dispatch = useAppDispatch()
  const { sortBy, groupBy, viewMode, showCompleted, statusFilter } =
    useAppSelector(selectTasksUi)
  // Board columns are statuses: only offered in views mixing several.
  const canShowBoard = isMixedStatusView(statusFilter)
  const isBoard = viewMode === 'board' && canShowBoard

  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 space-y-0.5">
        <h1 className="truncate text-2xl font-semibold tracking-tight">
          {title}
        </h1>
        <p className="text-muted-foreground text-sm" data-testid="tasks-count">
          {subtitle}
        </p>
      </div>

      <div className="flex items-center gap-1.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              // The text is hidden on small screens.
              aria-label={t('toolbar.display.string')}
              data-testid="tasks-display-menu"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">
                {t('toolbar.display.string')}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              {t('toolbar.sort.title.string')}
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={sortBy}
              onValueChange={(value) =>
                dispatch(setSortBy(value as TaskSortBy))
              }
            >
              <DropdownMenuRadioItem value="due">
                {t('toolbar.sort.due.string')}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="priority">
                {t('toolbar.sort.priority.string')}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="title">
                {t('toolbar.sort.title_field.string')}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="created">
                {t('toolbar.sort.created.string')}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>

            {!isBoard && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>
                  {t('toolbar.group.title.string')}
                </DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={groupBy}
                  onValueChange={(value) =>
                    dispatch(setGroupBy(value as TaskGroupBy))
                  }
                >
                  <DropdownMenuRadioItem value="date">
                    {t('toolbar.group.date.string')}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="priority">
                    {t('toolbar.group.priority.string')}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="calendar">
                    {t('toolbar.group.calendar.string')}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="none">
                    {t('toolbar.group.none.string')}
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </>
            )}

            {canShowBoard && !isBoard && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={showCompleted}
                  onCheckedChange={(checked) =>
                    dispatch(setShowCompleted(checked === true))
                  }
                  data-testid="tasks-show-completed"
                >
                  {t('show_completed.string')}
                </DropdownMenuCheckboxItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {!isBoard && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canSelect}
            onClick={onEnterSelectionMode}
            aria-label={t('toolbar.select.string')}
            title={t('toolbar.select.string')}
            data-testid="tasks-enter-selection-mode"
          >
            <CheckSquare className="h-4 w-4" aria-hidden />
          </Button>
        )}

        {/* Last, so the buttons that come and go never move it. */}
        {canShowBoard && (
          <ToggleGroup
            type="single"
            value={viewMode}
            onValueChange={(value) =>
              value && dispatch(setViewMode(value as TaskViewMode))
            }
            variant="outline"
            size="sm"
            aria-label={t('toolbar.view.title.string')}
          >
            <ToggleGroupItem
              value="list"
              aria-label={t('toolbar.view.list.string')}
              title={t('toolbar.view.list.string')}
              data-testid="tasks-view-list"
            >
              <List className="h-4 w-4" aria-hidden />
            </ToggleGroupItem>
            <ToggleGroupItem
              value="board"
              aria-label={t('toolbar.view.board.string')}
              title={t('toolbar.view.board.string')}
              data-testid="tasks-view-board"
            >
              <Columns3 className="h-4 w-4" aria-hidden />
            </ToggleGroupItem>
          </ToggleGroup>
        )}
      </div>
    </header>
  )
}

export default memo(TasksToolbar)
