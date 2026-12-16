'use client'

import { createLazyImport } from '@/components/lazy-components'
import Spinner from '@/components/ui/spinner'

// Loading component for the calendar
const CalendarLoader = () => {
  return (
    <div className="bg-muted/50 flex min-h-[300px] items-center justify-center rounded-lg border p-4">
      <div className="animate-skeleton-in text-center">
        <Spinner size="lg" className="text-muted-foreground" />
      </div>
    </div>
  )
}

// Lazy load the actual calendar component
const LazyCalendar = createLazyImport(
  () => import('./calendar-core'),
  <CalendarLoader />
)

// Export the lazy-loaded calendar with the same interface
export type { CalendarProps } from './calendar-core'
export { LazyCalendar as Calendar }
