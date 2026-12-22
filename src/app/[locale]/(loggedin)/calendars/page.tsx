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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonDetail from '@/components/ui/skeletons/skeleton-detail'
import {
  useDeleteCalendarEventMutation,
  useGetCalendarEventByIdQuery,
  useUpdateCalendarEventMutation,
  type CalendarEvent,
} from '@/features/calendars'
import { CALENDAR_PERIOD_ID } from '@/features/calendars/calendar-constants'
import { registerCalendarEventSelection } from '@/features/calendars/calendar-event-selection-bridge'
import { DEFAULT_CALENDAR_COLOR } from '@/features/calendars/calendars-types'
import CalendarLoadError from '@/features/calendars/components/calendar-load-error'
import { CalendarToolbar } from '@/features/calendars/components/calendar-toolbar'
import { LazyCalendarView } from '@/features/calendars/components/calendar-view-lazy'
import { LazyEventForm } from '@/features/calendars/components/event-form-lazy'
import {
  eventNeedsRecurrenceScope,
  RecurrenceScopeDialog,
  type RecurrenceScope,
} from '@/features/calendars/components/recurrence-scope-dialog'
import Visualization from '@/features/calendars/components/visualization'
import { useCalendarState } from '@/features/calendars/hooks/useCalendarState'
import { useCalendarVisibility } from '@/features/calendars/hooks/useCalendarVisibility'
import {
  getCalendarColumns,
  isDropInOtherCalendar,
} from '@/features/calendars/utils/calendar-columns'
import { DAY_BY_CALENDAR_VIEW } from '@/features/calendars/utils/calendar-view-mode'
import {
  findCalendarByRef,
  getEventPermissions,
} from '@/features/calendars/utils/event-permissions'
import { isCalendarWritable } from '@/features/calendars/utils/is-calendar-writable'
import {
  followMovedEvent,
  mergeEventDetailWithListSelection,
  pickNonEmptyCalendarRef,
} from '@/features/calendars/utils/merge-event-detail'
import { planRecurringDelete } from '@/features/calendars/utils/recurring-event-delete'
import { useNotification } from '@/features/notifications/useNotification'
import { useIsOtherOwner } from '@/hooks/use-is-other-owner'
import { firstFocusableIn, focusIfLost } from '@/lib/a11y/focus'
import { cn } from '@/lib/utils'
import {
  formDialogContentClassName,
  formDialogHeaderClassName,
  formDialogTitleClassName,
} from '@/lib/utils/form-dialog-layout'
import { Pencil } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRouter, useSearchParams } from 'next/navigation'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SlotInfo } from 'react-big-calendar'
import type { EventInteractionArgs } from 'react-big-calendar/lib/addons/dragAndDrop'

type CalendarGridEvent = CalendarEvent & {
  start: Date
  end: Date
  allDay: boolean
}

const EDIT_EVENT_BUTTON_ID = 'calendar-edit-event'

const CalendarPage = () => {
  const t = useTranslations('CALENDARS')
  const router = useRouter()
  const searchParams = useSearchParams()
  const deepLinkEventKey = searchParams.get('event')
  const calendarState = useCalendarState()
  const { isCalendarVisible } = useCalendarVisibility()
  const isOtherOwner = useIsOtherOwner()
  const notification = useNotification()
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [dialogMode, setDialogMode] = useState<'view' | 'edit'>('view')
  const [deleteScopeDialogOpen, setDeleteScopeDialogOpen] = useState(false)
  const [deleteCalendarEvent] = useDeleteCalendarEventMutation()
  const [updateCalendarEvent] = useUpdateCalendarEventMutation()

  const rawEventKey = selectedEvent?.key ?? selectedEvent?.id ?? null
  const eventKeyForQuery =
    typeof rawEventKey === 'string' && rawEventKey.length > 0
      ? rawEventKey
      : null

  const { data: detailedEvent, isFetching: isDetailFetching } =
    useGetCalendarEventByIdQuery(
      { eventKey: eventKeyForQuery ?? '' },
      { skip: eventKeyForQuery === null }
    )

  const { data: deepLinkEvent, isSuccess: isDeepLinkLoaded } =
    useGetCalendarEventByIdQuery(
      { eventKey: deepLinkEventKey ?? '' },
      { skip: !deepLinkEventKey }
    )

  const handleSelectEvent = useCallback((event: CalendarEvent) => {
    setDialogMode('view')
    setSelectedEvent(event)
  }, [])

  useEffect(() => {
    return registerCalendarEventSelection(handleSelectEvent)
  }, [handleSelectEvent])

  useEffect(() => {
    if (!deepLinkEventKey || !isDeepLinkLoaded || !deepLinkEvent) return

    queueMicrotask(() => {
      handleSelectEvent(deepLinkEvent)
    })

    const params = new URLSearchParams(searchParams.toString())
    params.delete('event')
    const query = params.toString()
    router.replace(query ? `/calendars?${query}` : '/calendars', {
      scroll: false,
    })
  }, [
    deepLinkEvent,
    deepLinkEventKey,
    handleSelectEvent,
    isDeepLinkLoaded,
    router,
    searchParams,
  ])

  const calendarColumns = useMemo(
    () =>
      getCalendarColumns(
        calendarState.calendarsData,
        isOtherOwner,
        isCalendarVisible
      ),
    [calendarState.calendarsData, isCalendarVisible, isOtherOwner]
  )

  // Switching between the details and the form replaces what had the focus.
  const eventDialogRef = useRef<HTMLDivElement>(null)
  const lastDialogMode = useRef(dialogMode)
  useEffect(() => {
    if (lastDialogMode.current === dialogMode) return
    lastDialogMode.current = dialogMode
    if (!selectedEvent) return
    return focusIfLost(() => {
      if (dialogMode === 'view') {
        return document.getElementById(EDIT_EVENT_BUTTON_ID)
      }
      const form = eventDialogRef.current?.querySelector('form')
      return form ? firstFocusableIn(form) : null
    })
  }, [dialogMode, selectedEvent])

  const handleSelectSlot = useCallback(
    (slotInfo: SlotInfo) => {
      // In the day-by-calendar view the slot's column is the target calendar.
      const inColumn =
        slotInfo.resourceId !== undefined && slotInfo.resourceId !== null
      const targetCalendar = inColumn
        ? findCalendarByRef(
            calendarState.calendarsData,
            String(slotInfo.resourceId)
          )
        : calendarState.defaultCalendar
      if (!isCalendarWritable(targetCalendar)) {
        // Tell why nothing opens when the user picked a read-only column.
        if (inColumn) {
          notification.info(
            'calendar_event_read_only_calendar.title.string',
            'calendar_event_read_only_calendar.message.string'
          )
        }
        return
      }
      calendarState.handleSelectSlot(slotInfo)
    },
    [calendarState, notification]
  )

  const handleEventDrop = useCallback(
    (args: EventInteractionArgs<CalendarGridEvent>) => {
      if (
        calendarState.view === DAY_BY_CALENDAR_VIEW &&
        isDropInOtherCalendar(
          args.event,
          args.resourceId,
          calendarState.calendarsData
        )
      ) {
        // NOTIFICATIONS keys, translated by the notification toaster.
        notification.info(
          'calendar_event_other_calendar_drop.title.string',
          'calendar_event_other_calendar_drop.message.string'
        )
        return
      }
      calendarState.handleEventDrop(args)
    },
    [calendarState, notification]
  )

  const visibleEvents = useMemo(() => {
    return calendarState.events.filter((event) =>
      isCalendarVisible(event.calendar_id ?? '')
    )
  }, [calendarState.events, isCalendarVisible])

  const displayEvent = useMemo(() => {
    if (!selectedEvent) return null
    const merged = mergeEventDetailWithListSelection(
      selectedEvent,
      detailedEvent
    )
    if (detailedEvent?.attendees?.length) {
      return { ...merged, attendees: detailedEvent.attendees }
    }
    return merged
  }, [detailedEvent, selectedEvent])

  const eventCalendarKey = useMemo(() => {
    if (!selectedEvent) return ''
    const fromEvent = pickNonEmptyCalendarRef(
      selectedEvent.calendar_id,
      selectedEvent.calendar_key,
      detailedEvent?.calendar_id,
      detailedEvent?.calendar_key
    )
    if (fromEvent) return fromEvent
    return pickNonEmptyCalendarRef(
      calendarState.defaultCalendar?.key,
      calendarState.defaultCalendar?.id
    )
  }, [calendarState.defaultCalendar, detailedEvent, selectedEvent])

  const selectedEventCalendar = useMemo(
    () => findCalendarByRef(calendarState.calendarsData, eventCalendarKey),
    [calendarState.calendarsData, eventCalendarKey]
  )

  const eventPermissions = useMemo(
    () =>
      displayEvent
        ? getEventPermissions(displayEvent, selectedEventCalendar)
        : null,
    [displayEvent, selectedEventCalendar]
  )

  const isDeletedRef = useRef(false)
  const handleDeleteSelectedEvent = async (scope?: RecurrenceScope) => {
    if (!selectedEvent) return

    const eventKey = selectedEvent.key ?? selectedEvent.id ?? selectedEvent.uid
    if (!eventKey) return

    try {
      if (scope && displayEvent && eventNeedsRecurrenceScope(displayEvent)) {
        const plan = planRecurringDelete(displayEvent, scope)
        if (!plan) {
          // NOTIFICATIONS keys, translated by the notification toaster.
          notification.error(
            'calendar_event_occurrence_not_deleted.title.string',
            'calendar_event_occurrence_not_deleted.message.string'
          )
          return
        }
        if (plan.kind === 'patch') {
          await updateCalendarEvent({
            eventKey: plan.eventKey,
            body: plan.body,
          }).unwrap()
        } else {
          await deleteCalendarEvent(plan.eventKey).unwrap()
        }
      } else {
        await calendarState.handleDeleteEvent(selectedEvent)
      }
      isDeletedRef.current = true
      setSelectedEvent(null)
    } catch {
      // Event mutation notifications are handled by RTK Query.
    }
  }

  const handleDeleteWithScope = async (scope: RecurrenceScope) => {
    setDeleteScopeDialogOpen(false)
    await handleDeleteSelectedEvent(scope)
  }

  const handleConfirmDeleteClick = () => {
    if (!selectedEvent) return
    if (eventNeedsRecurrenceScope(selectedEvent)) {
      setDeleteScopeDialogOpen(true)
      return
    }
    void handleDeleteSelectedEvent()
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <div className="shrink-0">
        <CalendarToolbar
          view={calendarState.view}
          date={calendarState.date}
          onViewChange={calendarState.handleViewChange}
          onNavigatePrevious={calendarState.navigateToPrevious}
          onNavigateToday={calendarState.navigateToToday}
          onNavigateNext={calendarState.navigateToNext}
          onNavigateDate={calendarState.handleNavigate}
          timezone={calendarState.timezone}
          onTimezoneChange={calendarState.setTimezone}
          isLoading={calendarState.isEventsFetching}
        />
      </div>
      {calendarState.loadError && (
        <CalendarLoadError
          kind={calendarState.loadError}
          onRetry={calendarState.retryLoad}
          className="shrink-0 border-b px-4 py-2"
        />
      )}
      <div className="flex-1 overflow-hidden">
        <LazyCalendarView
          view={calendarState.view}
          date={calendarState.date}
          events={visibleEvents}
          selectedSlot={calendarState.selectedSlot}
          calendarColorMap={calendarState.calendarColorMap}
          defaultColor={calendarState.defaultColor}
          calendars={calendarState.calendarsData ?? []}
          calendarColumns={calendarColumns}
          defaultCalendarId={
            calendarState.defaultCalendar?.key ??
            calendarState.defaultCalendar?.id
          }
          onViewChange={calendarState.handleViewChange}
          onNavigate={calendarState.handleNavigate}
          onSelectSlot={handleSelectSlot}
          onSelectedSlotClose={() => calendarState.setSelectedSlot(null)}
          onSelectEvent={handleSelectEvent}
          onDeleteEvent={calendarState.handleDeleteEvent}
          onEventDrop={handleEventDrop}
          onEventResize={calendarState.handleEventResize}
        />
      </div>
      <Dialog
        open={selectedEvent !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedEvent(null)
            setDialogMode('view')
          }
        }}
      >
        <DialogContent
          ref={eventDialogRef}
          onCloseAutoFocus={(event) => {
            // The deleted event cannot take the focus back.
            if (!isDeletedRef.current) return
            isDeletedRef.current = false
            event.preventDefault()
            document.getElementById(CALENDAR_PERIOD_ID)?.focus()
          }}
          className={cn(
            dialogMode === 'edit'
              ? formDialogContentClassName('2xl')
              : 'max-h-[90vh] overflow-y-auto sm:max-w-2xl'
          )}
        >
          {selectedEvent && displayEvent && dialogMode === 'view' && (
            <>
              {isDetailFetching && eventKeyForQuery !== null ? (
                <div className={cn('flex flex-col gap-3 p-4')}>
                  {/* Visualization shows the visible title once loaded. */}
                  <DialogTitle className={cn('sr-only')}>
                    {eventPermissions?.canViewDetails === false
                      ? t('visualization.restricted.title.string')
                      : selectedEvent.title}
                  </DialogTitle>
                  <LoadingRegion>
                    <SkeletonDetail sections={[1, 2]} className="p-0" />
                  </LoadingRegion>
                </div>
              ) : (
                <Visualization
                  data={displayEvent}
                  accentColor={
                    selectedEventCalendar?.color ?? DEFAULT_CALENDAR_COLOR
                  }
                  permissions={eventPermissions ?? undefined}
                  timeZone={calendarState.timezone}
                />
              )}
              <div
                className={cn(
                  'mt-4 flex flex-wrap items-center justify-between gap-2'
                )}
              >
                {eventPermissions?.canModify && (
                  <Button
                    id={EDIT_EVENT_BUTTON_ID}
                    type="button"
                    variant="outline"
                    disabled={isDetailFetching && eventKeyForQuery !== null}
                    onClick={() => setDialogMode('edit')}
                  >
                    <Pencil className={cn('mr-2 h-4 w-4')} />
                    {t('forms.editEvent.string')}
                  </Button>
                )}
                {eventPermissions?.canDelete && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="destructive"
                        className={cn('ml-auto')}
                        disabled={isDetailFetching && eventKeyForQuery !== null}
                      >
                        {t('forms.deleteEvent.confirm.button.string')}
                      </Button>
                    </AlertDialogTrigger>
                    {/* The detail dialog already dims the page: a full
                        second backdrop would turn it almost black. */}
                    <AlertDialogContent overlayClassName={cn('bg-black/20')}>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          {t('forms.deleteEvent.confirm.title.string')}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          {selectedEvent.title
                            ? t(
                                'forms.deleteEvent.confirm.descriptionNamed.string',
                                { title: selectedEvent.title }
                              )
                            : t('forms.deleteEvent.confirm.description.string')}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>
                          {t('common.cancel.string')}
                        </AlertDialogCancel>
                        <AlertDialogAction
                          className={buttonVariants({ variant: 'destructive' })}
                          onClick={handleConfirmDeleteClick}
                        >
                          {t('forms.deleteEvent.confirm.button.string')}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </>
          )}
          {selectedEvent && displayEvent && dialogMode === 'edit' && (
            <>
              <DialogHeader className={formDialogHeaderClassName}>
                <DialogTitle className={formDialogTitleClassName}>
                  {selectedEvent.title}
                </DialogTitle>
              </DialogHeader>
              <div
                className={cn('flex min-h-0 flex-1 flex-col overflow-hidden')}
              >
                <LazyEventForm
                  key={eventKeyForQuery ?? 'edit-event'}
                  event={displayEvent}
                  calendarKey={eventCalendarKey}
                  calendars={calendarState.calendarsData ?? []}
                  onCancel={() => setDialogMode('view')}
                  onUpdated={(updated) => {
                    // A calendar change gives the event a new key: follow it,
                    // the old one no longer exists.
                    if (updated.key && updated.key !== eventKeyForQuery) {
                      setSelectedEvent((selected) =>
                        followMovedEvent(selected, updated)
                      )
                    }
                  }}
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <RecurrenceScopeDialog
        open={deleteScopeDialogOpen}
        mode="delete"
        onSelect={handleDeleteWithScope}
        onCancel={() => setDeleteScopeDialogOpen(false)}
      />
    </div>
  )
}

export default memo(CalendarPage)
