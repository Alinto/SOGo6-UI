import { useDraggable } from '@dnd-kit/core'
import React from 'react'
import type { AppDragData } from './types'

function Draggable({
  children,
  id,
  data,
  className,
}: {
  children: React.ReactNode
  id: string
  data?: AppDragData
  className?: string
}) {
  // dnd-kit's `attributes` are left out on purpose: they turn the wrapper into
  // a focusable role="button" around the row's own link and buttons, while no
  // keyboard sensor can start a drag. Keyboard users move items from the menus.
  const { listeners, setNodeRef } = useDraggable({
    id,
    data,
  })

  return (
    <div ref={setNodeRef} className={className} {...listeners}>
      {children}
    </div>
  )
}
export default Draggable
