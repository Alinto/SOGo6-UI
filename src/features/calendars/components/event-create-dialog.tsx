'use client'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { type Calendar } from '@/features/calendars'
import { LazyEventForm } from '@/features/calendars/components/event-form-lazy'
import { useDiscardGuard } from '@/features/calendars/hooks/use-discard-guard'
import { isWholeDaySelection } from '@/features/calendars/utils/all-day-range'
import {
  formDialogContentClassName,
  formDialogHeaderClassName,
  formDialogTitleClassName,
} from '@/lib/utils/form-dialog-layout'
import { useTranslations } from 'next-intl'
import { memo, useEffect } from 'react'
import type { SlotInfo } from 'react-big-calendar'
import DiscardChangesDialog from './discard-changes-dialog'

interface EventCreateDialogProps {
  selectedSlot: Pick<SlotInfo, 'start' | 'end'> | null
  calendarKey: string
  calendars: Calendar[]
  /** Title already typed in the quick creation card. */
  title?: string
  /** Timezone the slot was picked in, when not the browser's. */
  timeZone?: string
  onClose: () => void
}

function EventCreateDialog({
  selectedSlot,
  calendarKey,
  calendars,
  title,
  timeZone,
  onClose,
}: EventCreateDialogProps) {
  const t = useTranslations('CALENDARS')
  const { setDirty, requestClose, close, dialogProps } =
    useDiscardGuard(onClose)
  const open = selectedSlot !== null

  // Text carried over from the quick card is unsaved input too.
  useEffect(() => {
    if (open && title) setDirty(true)
  }, [open, setDirty, title])

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) requestClose()
        }}
      >
        <DialogContent className={formDialogContentClassName('4xl')}>
          <DialogHeader className={formDialogHeaderClassName}>
            <DialogTitle className={formDialogTitleClassName}>
              {t('events.create.string')}
            </DialogTitle>
          </DialogHeader>
          {selectedSlot ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <LazyEventForm
                calendarKey={calendarKey}
                calendars={calendars}
                start={selectedSlot.start}
                end={selectedSlot.end}
                allDay={isWholeDaySelection(
                  selectedSlot.start,
                  selectedSlot.end
                )}
                initialTitle={title}
                timeZone={timeZone}
                onDirtyChange={(dirty) => setDirty(dirty || Boolean(title))}
                onCancel={close}
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
      <DiscardChangesDialog {...dialogProps} />
    </>
  )
}

export default memo(EventCreateDialog)
