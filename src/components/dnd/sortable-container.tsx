import type { DragEndEvent } from '@dnd-kit/core'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import React from 'react'
import { type UseFieldArrayMove } from 'react-hook-form'
import { useDndAccessibility } from './use-dnd-accessibility'

interface SortableContainerProps {
  children: React.ReactNode
  items: string[]
  setItem: UseFieldArrayMove
  /** Name of an item, read by screen readers while it moves. */
  getName: (id: string) => string
}

function SortableContainer({
  children,
  items,
  setItem,
  getName,
}: SortableContainerProps) {
  const accessibility = useDndAccessibility({
    getName: (id) => getName(String(id)),
    items,
  })
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  return (
    <DndContext
      sensors={sensors}
      accessibility={accessibility}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event

    if (over && active.id !== over.id) {
      const oldIndex = items.indexOf(active.id as string)
      const newIndex = items.indexOf(over.id as string)
      setItem(oldIndex, newIndex)
    }
  }
}

export default SortableContainer
