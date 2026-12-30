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
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import Spinner from '@/components/ui/spinner'
import {
  useDeleteCalendarEventMutation,
  useGetCalendarEventByIdQuery,
  useUpdateCalendarEventMutation,
  type CalendarEvent,
} from '@/features/calendars'
import { CALENDAR_PERIOD_ID } from '@/features/calendars/calendar-constants'
import { registerCalendarEventSelection } from '@/features/calendars/calendar-event-selection-bridge'
import { DEFAULT_CALENDAR_COLOR } from '@/features/calendars/calendars-types'
import AnchoredPanel, {
  type PanelAnchor,
} from '@/features/calendars/components/anchored-panel'
import CalendarLoadError from '@/features/calendars/components/calendar-load-error'
import { CalendarToolbar } from '@/features/calendars/components/calendar-toolbar'
import { LazyCalendarView } from '@/features/calendars/components/calendar-view-lazy'
import DiscardChangesDialog from '@/features/calendars/components/discard-changes-dialog'
import { LazyEventForm } from '@/features/calendars/components/event-form-lazy'
import ActiveLabelFilter from '@/features/calendars/components/labels/active-label-filter'
import {
  eventNeedsRecurrenceScope,
  RecurrenceScopeDialog,
  type RecurrenceScope,
} from '@/features/calendars/components/recurrence-scope-dialog'
import Visualization from '@/features/calendars/components/visualization'
import { useCalendarShortcuts } from '@/features/calendars/hooks/use-calendar-shortcuts'
import { useDiscardGuard } from '@/features/calendars/hooks/use-discard-guard'
import { useCalendarState } from '@/features/calendars/hooks/useCalendarState'
import { useCalendarVisibility } from '@/features/calendars/hooks/useCalendarVisibility'
import { requestCreateEvent } from '@/features/calendars/store/calendar-ui-slice'
import {
  getCalendarColumns,
  isDropInOtherCalendar,
} from '@/features/calendars/utils/calendar-columns'
import {
  readShortcutsEnabled,
  storeShortcutsEnabled,
} from '@/features/calendars/utils/calendar-storage'
import { DAY_BY_CALENDAR_VIEW } from '@/features/calendars/utils/calendar-view-mode'
import type { EventDisplayState } from '@/features/calendars/utils/event-appearance'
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
import { getLastInput } from '@/lib/a11y/last-input'
import { useAppDispatch } from '@/lib/redux/hooks'
import { cn } from '@/lib/utils'
import {
  formDialogContentClassName,
  formDialogHeaderClassName,
  formDialogTitleClassName,
} from '@/lib/utils/form-dialog-layout'
import { Pencil, Trash2, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRouter, useSearchParams } from 'next/navigation'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SlotInfo } from 'react-big-calendar'
import type { EventInteractionArgs } from 'react-big-calendar/lib/addons/dragAndDrop'

type CalendarGridEvent = CalendarEvent & {
  start: Date
  end: Date
  allDay: boolean
  displayState?: EventDisplayState
}

const getPeriodHeading = () => document.getElementById(CALENDAR_PERIOD_ID)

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
  const [eventAnchor, setEventAnchor] = useState<PanelAnchor | null>(null)
  /** Question asked before a deletion: one dialog, whatever the event. */
  const [deleteQuestion, setDeleteQuestion] = useState<
    'confirm' | 'scope' | null
  >(null)
  const dispatch = useAppDispatch()
  const [shortcutsEnabled, setShortcutsEnabled] = useState(true)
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

  const handleSelectEvent = useCallback(
    (event: CalendarEvent, anchor?: PanelAnchor) => {
      setDialogMode('view')
      setEventAnchor(anchor ?? null)
      setSelectedEvent(event)
    },
    []
  )

  const closeEvent = useCallback(() => {
    setSelectedEvent(null)
    setDialogMode('view')
  }, [])
  const editGuard = useDiscardGuard(closeEvent)

  // The edit form and the search open without anything to go back to.
  const wasEventOpen = useRef(false)
  useEffect(() => {
    const isClosing = wasEventOpen.current && selectedEvent === null
    wasEventOpen.current = selectedEvent !== null
    if (!isClosing) return
    return focusIfLost(() => eventAnchor?.getOpener?.() ?? getPeriodHeading())
  }, [eventAnchor, selectedEvent])

  // The form loads after its dialog, whose first control is then "Close".
  const editDialogRef = useRef<HTMLDivElement>(null)
  const focusEditForm = (event: Event) => {
    if (getLastInput() !== 'other') return
    event.preventDefault()
    editDialogRef.current?.focus()
    focusIfLost(() => {
      const form = editDialogRef.current?.querySelector('form')
      return form && firstFocusableIn(form)
    })
  }

  // Read after mount: the server does not know this device's choice.
  useEffect(() => {
    queueMicrotask(() => setShortcutsEnabled(readShortcutsEnabled()))
  }, [])

  useCalendarShortcuts(
    {
      onCreate: () => dispatch(requestCreateEvent()),
      onToday: calendarState.navigateToToday,
      onPrevious: calendarState.navigateToPrevious,
      onNext: calendarState.navigateToNext,
      onViewChange: calendarState.handleViewChange,
    },
    shortcutsEnabled
  )

  useEffect(() => {
    return registerCalendarEventSelection((event) => handleSelectEvent(event))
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
      // The deleted event cannot take the focus back.
      setEventAnchor(
        (anchor) => anchor && { ...anchor, getOpener: getPeriodHeading }
      )
      setSelectedEvent(null)
    } catch {
      // Event mutation notifications are handled by RTK Query.
    }
  }

  const handleDeleteWithScope = async (scope: RecurrenceScope) => {
    await handleDeleteSelectedEvent(scope)
    setDeleteQuestion(null)
  }

  const handleDeleteClick = () => {
    if (!displayEvent) return
    setDeleteQuestion(
      eventNeedsRecurrenceScope(displayEvent) ? 'scope' : 'confirm'
    )
  }

  const isDetailLoading = isDetailFetching && eventKeyForQuery !== null
  const eventLabel =
    eventPermissions?.canViewDetails === false
      ? t('visualization.restricted.title.string')
      : (selectedEvent?.title ?? '')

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
          shortcutsEnabled={shortcutsEnabled}
          onShortcutsEnabledChange={(enabled) => {
            setShortcutsEnabled(enabled)
            storeShortcutsEnabled(enabled)
          }}
          isLoading={calendarState.isEventsFetching}
        />
      </div>
      <ActiveLabelFilter className="shrink-0 border-b px-4 py-1.5" />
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
          timeZone={calendarState.timezone}
          selectedEventId={selectedEvent?.id ?? null}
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
      <AnchoredPanel
        open={
          selectedEvent !== null &&
          dialogMode === 'view' &&
          deleteQuestion === null
        }
        anchor={eventAnchor}
        label={eventLabel}
        onClose={closeEvent}
      >
        {selectedEvent && displayEvent && (
          <>
            <div className="flex shrink-0 items-center justify-end gap-1 px-2 pt-2">
              {isDetailLoading && (
                <Spinner size="xs" className="text-muted-foreground mr-1" />
              )}
              {eventPermissions?.canModify && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9"
                  disabled={isDetailLoading}
                  onClick={() => setDialogMode('edit')}
                  aria-label={t('forms.editEvent.string')}
                  title={t('forms.editEvent.string')}
                >
                  <Pencil className="size-4" />
                </Button>
              )}
              {eventPermissions?.canDelete && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9"
                  disabled={isDetailLoading}
                  onClick={handleDeleteClick}
                  aria-label={t('forms.deleteEvent.confirm.button.string')}
                  title={t('forms.deleteEvent.confirm.button.string')}
                >
                  <Trash2 className="size-4" />
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9"
                onClick={closeEvent}
                aria-label={t('common.close.string')}
              >
                <X className="size-4" />
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5">
              <Visualization
                data={displayEvent}
                accentColor={
                  selectedEventCalendar?.color ?? DEFAULT_CALENDAR_COLOR
                }
                calendarName={selectedEventCalendar?.name}
                permissions={eventPermissions ?? undefined}
                timeZone={calendarState.timezone}
              />
            </div>
          </>
        )}
      </AnchoredPanel>
      <Dialog
        open={selectedEvent !== null && dialogMode === 'edit'}
        onOpenChange={(open) => {
          if (!open) editGuard.requestClose()
        }}
      >
        <DialogContent
          ref={editDialogRef}
          onOpenAutoFocus={focusEditForm}
          className={formDialogContentClassName('4xl')}
        >
          {selectedEvent && displayEvent && dialogMode === 'edit' && (
            <>
              <DialogHeader className={formDialogHeaderClassName}>
                <DialogTitle className={formDialogTitleClassName}>
                  {t('forms.editEvent.string')}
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
                  onDirtyChange={editGuard.setDirty}
                  onCancel={() => {
                    editGuard.setDirty(false)
                    setDialogMode('view')
                  }}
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
      <DiscardChangesDialog {...editGuard.dialogProps} />
      <AlertDialog
        open={deleteQuestion === 'confirm'}
        onOpenChange={(open) => {
          if (!open) setDeleteQuestion(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('forms.deleteEvent.confirm.title.string')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedEvent?.title
                ? t('forms.deleteEvent.confirm.descriptionNamed.string', {
                    title: selectedEvent.title,
                  })
                : t('forms.deleteEvent.confirm.description.string')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel.string')}</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: 'destructive' })}
              onClick={() => void handleDeleteSelectedEvent()}
            >
              {t('forms.deleteEvent.confirm.button.string')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <RecurrenceScopeDialog
        open={deleteQuestion === 'scope'}
        mode="delete"
        onSelect={handleDeleteWithScope}
        onCancel={() => setDeleteQuestion(null)}
      />
    </div>
  )
}

export default memo(CalendarPage)
