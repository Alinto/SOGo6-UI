'use client'

import type { Calendar } from '@/features/calendars'
import { useDiscardGuard } from '@/features/calendars/hooks/use-discard-guard'
import { useTranslations } from 'next-intl'
import { memo, useCallback, useMemo, useState } from 'react'
import type { SlotInfo } from 'react-big-calendar'
import AnchoredPanel, {
  anchorFromBox,
  type PanelAnchor,
} from './anchored-panel'
import DiscardChangesDialog from './discard-changes-dialog'
import EventCreateDialog from './event-create-dialog'
import QuickCreate, { type QuickCreateDraft } from './quick-create'

/** Screen place of a grid selection, from what react-big-calendar reports. */
function pointerAnchor(slot: SlotInfo): PanelAnchor | null {
  if (slot.bounds) {
    const { left, top, right, bottom } = slot.bounds as unknown as DOMRect
    if ([left, top, right, bottom].every(Number.isFinite)) {
      // Selection boxes are in page coordinates.
      return anchorFromBox(
        left - window.scrollX,
        top - window.scrollY,
        right - left,
        bottom - top
      )
    }
  }
  return slot.box ? anchorFromBox(slot.box.clientX, slot.box.clientY) : null
}

/** Next to the block drawn for the new event, else where the user clicked. */
function slotAnchor(slot: SlotInfo): PanelAnchor | null {
  const pointer = pointerAnchor(slot)
  if (!pointer) return null
  return {
    getRect: () =>
      document.querySelector('.sogo-event-draft')?.getBoundingClientRect() ??
      pointer.getRect(),
  }
}

interface SlotCreateProps {
  selectedSlot: SlotInfo | null
  calendarKey: string
  calendars: Calendar[]
  timeZone: string
  onSlotChange: (slot: SlotInfo) => void
  onClose: () => void
}

/**
 * Creation from a slot of the grid: the quick card first, the full form
 * with "More options" (what was typed is kept).
 */
function SlotCreate({
  selectedSlot,
  calendarKey,
  calendars,
  timeZone,
  onSlotChange,
  onClose,
}: SlotCreateProps) {
  const t = useTranslations('CALENDARS')
  const [draft, setDraft] = useState<QuickCreateDraft | null>(null)
  const { setDirty, requestClose, close, dialogProps } =
    useDiscardGuard(onClose)

  // The place is fixed when the slot is picked: editing the times in the
  // card must not move it. `slots` keeps its identity across those edits.
  const slotIdentity = selectedSlot?.slots
  const anchor = useMemo(
    () => (selectedSlot ? slotAnchor(selectedSlot) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slotIdentity]
  )

  const handleFormClose = useCallback(() => {
    setDraft(null)
    close()
  }, [close])

  return (
    <>
      <AnchoredPanel
        open={selectedSlot !== null && draft === null}
        anchor={anchor}
        label={t('events.create.string')}
        onClose={requestClose}
      >
        {selectedSlot && (
          <QuickCreate
            start={selectedSlot.start}
            end={selectedSlot.end}
            calendarKey={calendarKey}
            calendars={calendars}
            timeZone={timeZone}
            onBoundsChange={(start, end) =>
              onSlotChange({ ...selectedSlot, start, end })
            }
            onDirtyChange={setDirty}
            onMoreOptions={setDraft}
            onCreated={close}
            onClose={requestClose}
          />
        )}
      </AnchoredPanel>
      <EventCreateDialog
        selectedSlot={draft}
        calendarKey={draft?.calendarKey ?? calendarKey}
        calendars={calendars}
        title={draft?.title}
        timeZone={timeZone}
        onClose={handleFormClose}
      />
      <DiscardChangesDialog {...dialogProps} />
    </>
  )
}

export default memo(SlotCreate)
