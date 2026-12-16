import Spinner from '@/components/ui/spinner'
/** Lightweight placeholder while react-big-calendar chunk loads */
export function CalendarViewLoader() {
  return (
    <div
      data-testid="calendar-view-loader"
      className="animate-skeleton-in flex h-full min-h-[200px] flex-1 items-center justify-center"
      aria-busy="true"
    >
      <Spinner size="xl" className="text-muted-foreground" />
    </div>
  )
}
