'use client'

import type { DndContextProps, UniqueIdentifier } from '@dnd-kit/core'
import { useTranslations } from 'next-intl'
import { useMemo } from 'react'

interface UseDndAccessibilityOptions {
  /** Name of the item being moved. */
  getName: (id: UniqueIdentifier) => string
  /** Name of a place to drop on; without it, positions in `items` are read. */
  getTargetName?: (id: UniqueIdentifier) => string
  items?: UniqueIdentifier[]
}

/**
 * Translated screen reader messages for a drag and drop done with the
 * keyboard. dnd-kit's own are in English and read raw ids.
 */
export function useDndAccessibility({
  getName,
  getTargetName,
  items,
}: UseDndAccessibilityOptions): DndContextProps['accessibility'] {
  const t = useTranslations('ANNOUNCEMENTS')

  return useMemo(() => {
    const position = (id: UniqueIdentifier) => ({
      position: (items?.indexOf(id) ?? -1) + 1,
      total: items?.length ?? 0,
    })

    return {
      screenReaderInstructions: { draggable: t('drag.instructions.string') },
      announcements: {
        onDragStart: ({ active }) =>
          t('drag.picked_up.string', { name: getName(active.id) }),
        onDragOver: ({ active, over }) => {
          if (!over) return undefined
          const name = getName(active.id)
          return getTargetName
            ? t('drag.over.string', { name, target: getTargetName(over.id) })
            : t('drag.position.string', { name, ...position(over.id) })
        },
        onDragEnd: ({ active, over }) => {
          const name = getName(active.id)
          if (!over) return t('drag.cancelled.string', { name })
          return getTargetName
            ? t('drag.dropped.string', { name, target: getTargetName(over.id) })
            : t('drag.dropped_position.string', { name, ...position(over.id) })
        },
        onDragCancel: ({ active }) =>
          t('drag.cancelled.string', { name: getName(active.id) }),
      },
    }
  }, [getName, getTargetName, items, t])
}
