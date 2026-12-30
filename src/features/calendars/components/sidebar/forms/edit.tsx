'use client'
import { DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DEFAULT_CALENDAR_COLOR } from '@/features/calendars/calendars-types'
import { useUpdateCalendarMutation } from '@/features/calendars/store/calendars-api'
import { FALLBACK_EVENT_MINUTES } from '@/features/calendars/utils/new-event-slot'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import React, { memo } from 'react'
import { useForm } from 'react-hook-form'
import CalendarFormCore from './calendar-form-core'
import type { CalendarAddFormData } from './calendar-form-types'
import { schema, type CalendarEditFormData } from './edit-schema'

interface EditFormProps {
  id: string
  name: string
  color?: string
  description?: string
  /** Minutes, as a string: value of the select. */
  eventDuration?: string
  eventNotifications?: Array<{
    type: 'notification' | 'email'
    timing: string
  }>
  allDayNotifications?: Array<{
    type: 'notification' | 'email'
    daysBefore: number
    time: string
  }>
  showBusyStatus?: boolean
  onClose?: () => void
}

const EditForm: React.FC<EditFormProps> = ({
  id,
  name,
  color,
  description,
  eventDuration,
  eventNotifications,
  allDayNotifications,
  showBusyStatus,
  onClose,
}) => {
  const t = useTranslations('CALENDARS')
  const [updateCalendar, { isLoading }] = useUpdateCalendarMutation()

  const form = useForm<CalendarEditFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      id,
      name,
      color: color || DEFAULT_CALENDAR_COLOR,
      description: description || '',
      eventDuration: eventDuration || String(FALLBACK_EVENT_MINUTES),
      showBusyStatus: showBusyStatus ?? false,
      eventNotifications: eventNotifications || [],
      allDayNotifications: allDayNotifications || [],
    },
  })

  const handleSubmit = async (values: CalendarEditFormData) => {
    try {
      await updateCalendar({
        key: values.id,
        name: values.name,
        color: values.color,
        // null clears it: PATCH keeps a key it does not receive.
        description: values.description || null,
        default_event_duration_min: Number(values.eventDuration) || null,
      }).unwrap()
      onClose?.()
      form.reset(values)
    } catch {
      // Notifications are handled by RTK Query onQueryStarted.
    }
  }

  const handleCancel = () => {
    onClose?.()
    form.reset()
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('forms.editCalendar.title.string')}</DialogTitle>
      </DialogHeader>
      <CalendarFormCore
        form={
          form as unknown as ReturnType<
            typeof useForm<CalendarAddFormData | CalendarEditFormData>
          >
        }
        onSubmit={
          handleSubmit as (
            values: CalendarAddFormData | CalendarEditFormData
          ) => Promise<void>
        }
        onCancel={handleCancel}
        isLoading={isLoading}
        formPrefix="editCalendar"
        showButtons={true}
        isFormDirty={form.formState.isDirty}
      />
    </>
  )
}

export default memo(EditForm)
